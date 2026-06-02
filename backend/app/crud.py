from sqlalchemy.orm import Session

from app import models, schemas

# Custom exceptions for clear business rules
class SKUAlreadyExistsException(Exception):
    pass

class EmailAlreadyExistsException(Exception):
    pass

class InsufficientStockException(Exception):
    def __init__(self, product_name: str, requested: int, available: int):
        self.product_name = product_name
        self.requested = requested
        self.available = available

class CustomerNotFoundException(Exception):
    pass

class ProductNotFoundException(Exception):
    pass

# --- Product CRUD ---
def get_product(db: Session, product_id: int):
    return db.query(models.Product).filter(models.Product.id == product_id).first()

def get_product_by_sku(db: Session, sku: str):
    return db.query(models.Product).filter(models.Product.sku == sku).first()

def get_products(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Product).order_by(models.Product.id.asc()).offset(skip).limit(limit).all()

def create_product(db: Session, product: schemas.ProductCreate):
    db_product = get_product_by_sku(db, product.sku)
    if db_product:
        raise SKUAlreadyExistsException(f"SKU '{product.sku}' already exists.")
    new_product = models.Product(**product.model_dump())
    db.add(new_product)
    db.commit()
    db.refresh(new_product)
    return new_product

def update_product(db: Session, product_id: int, product: schemas.ProductUpdate):
    db_product = get_product(db, product_id)
    if not db_product:
        return None
    
    update_data = product.model_dump(exclude_unset=True)
    if "sku" in update_data and update_data["sku"] != db_product.sku:
        existing_sku = get_product_by_sku(db, update_data["sku"])
        if existing_sku:
            raise SKUAlreadyExistsException(f"SKU '{update_data['sku']}' already exists.")
            
    for key, value in update_data.items():
        setattr(db_product, key, value)
        
    db.commit()
    db.refresh(db_product)
    return db_product

def delete_product(db: Session, product_id: int):
    db_product = get_product(db, product_id)
    if db_product:
        db.delete(db_product)
        db.commit()
        return True
    return False

# --- Customer CRUD ---
def get_customer(db: Session, customer_id: int):
    return db.query(models.Customer).filter(models.Customer.id == customer_id).first()

def get_customer_by_email(db: Session, email: str):
    return db.query(models.Customer).filter(models.Customer.email == email).first()

def get_customers(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Customer).order_by(models.Customer.id.asc()).offset(skip).limit(limit).all()

def create_customer(db: Session, customer: schemas.CustomerCreate):
    db_customer = get_customer_by_email(db, customer.email)
    if db_customer:
        raise EmailAlreadyExistsException(f"Customer email '{customer.email}' already registered.")
    new_customer = models.Customer(**customer.model_dump())
    db.add(new_customer)
    db.commit()
    db.refresh(new_customer)
    return new_customer

def delete_customer(db: Session, customer_id: int):
    db_customer = get_customer(db, customer_id)
    if db_customer:
        db.delete(db_customer)
        db.commit()
        return True
    return False

# --- Order CRUD ---
def get_order(db: Session, order_id: int):
    return db.query(models.Order).filter(models.Order.id == order_id).first()

def get_orders(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Order).order_by(models.Order.id.asc()).offset(skip).limit(limit).all()

def create_order(db: Session, order_in: schemas.OrderCreate):
    # Verify customer exists
    customer = get_customer(db, order_in.customer_id)
    if not customer:
        raise CustomerNotFoundException(f"Customer with ID {order_in.customer_id} not found.")

    if not order_in.items:
        raise ValueError("An order must have at least one product item.")

    total_amount = 0.0
    order_items = []
    
    try:
        # Check all items first before updating
        for item in order_in.items:
            product = get_product(db, item.product_id)
            if not product:
                raise ProductNotFoundException(f"Product with ID {item.product_id} not found.")
                
            if product.quantity < item.quantity:
                raise InsufficientStockException(product.name, item.quantity, product.quantity)
            
            # Deduct inventory
            product.quantity -= item.quantity
            item_total = product.price * item.quantity
            total_amount += item_total
            
            order_item = models.OrderItem(
                product_id=product.id,
                quantity=item.quantity,
                unit_price=product.price
            )
            order_items.append(order_item)
            
        # Create order
        new_order = models.Order(
            customer_id=order_in.customer_id,
            total_amount=total_amount,
            items=order_items
        )
        db.add(new_order)
        db.commit()
        db.refresh(new_order)
        return new_order
    except Exception as e:
        db.rollback()
        raise e

def delete_order(db: Session, order_id: int):
    db_order = get_order(db, order_id)
    if not db_order:
        return False
        
    try:
        # Restore product quantities
        for item in db_order.items:
            product = get_product(db, item.product_id)
            if product:
                product.quantity += item.quantity
        db.delete(db_order)
        db.commit()
        return True
    except Exception as e:
        db.rollback()
        raise e
