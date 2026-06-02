from typing import List, Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session, joinedload

from app import models, schemas


# ─── Product CRUD ────────────────────────────────────────────────────────────

def get_products(db: Session) -> List[models.Product]:
    return db.query(models.Product).all()


def get_product(db: Session, product_id: int) -> Optional[models.Product]:
    return db.query(models.Product).filter(models.Product.id == product_id).first()


def get_product_by_sku(db: Session, sku: str) -> Optional[models.Product]:
    return db.query(models.Product).filter(models.Product.sku == sku).first()


def create_product(db: Session, product: schemas.ProductCreate) -> models.Product:
    if get_product_by_sku(db, product.sku):
        raise HTTPException(status_code=409, detail=f"Product with SKU '{product.sku}' already exists.")
    db_product = models.Product(**product.model_dump())
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product


def update_product(db: Session, product_id: int, product_update: schemas.ProductUpdate) -> models.Product:
    db_product = get_product(db, product_id)
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found.")
    update_data = product_update.model_dump(exclude_unset=True)
    if "sku" in update_data and update_data["sku"] != db_product.sku:
        if get_product_by_sku(db, update_data["sku"]):
            raise HTTPException(status_code=409, detail=f"Product with SKU '{update_data['sku']}' already exists.")
    for field, value in update_data.items():
        setattr(db_product, field, value)
    db.commit()
    db.refresh(db_product)
    return db_product


def delete_product(db: Session, product_id: int) -> models.Product:
    db_product = get_product(db, product_id)
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found.")
    db.delete(db_product)
    db.commit()
    return db_product


# ─── Customer CRUD ───────────────────────────────────────────────────────────

def get_customers(db: Session) -> List[models.Customer]:
    return db.query(models.Customer).all()


def get_customer(db: Session, customer_id: int) -> Optional[models.Customer]:
    return db.query(models.Customer).filter(models.Customer.id == customer_id).first()


def get_customer_by_email(db: Session, email: str) -> Optional[models.Customer]:
    return db.query(models.Customer).filter(models.Customer.email == email.lower()).first()


def create_customer(db: Session, customer: schemas.CustomerCreate) -> models.Customer:
    if get_customer_by_email(db, customer.email):
        raise HTTPException(status_code=409, detail=f"Customer with email '{customer.email}' already exists.")
    db_customer = models.Customer(**customer.model_dump())
    db.add(db_customer)
    db.commit()
    db.refresh(db_customer)
    return db_customer


def delete_customer(db: Session, customer_id: int) -> models.Customer:
    db_customer = get_customer(db, customer_id)
    if not db_customer:
        raise HTTPException(status_code=404, detail="Customer not found.")
    db.delete(db_customer)
    db.commit()
    return db_customer


# ─── Order CRUD ──────────────────────────────────────────────────────────────

def get_orders(db: Session) -> List[models.Order]:
    return (
        db.query(models.Order)
        .options(
            joinedload(models.Order.customer),
            joinedload(models.Order.items).joinedload(models.OrderItem.product),
        )
        .all()
    )


def get_order(db: Session, order_id: int) -> Optional[models.Order]:
    return (
        db.query(models.Order)
        .options(
            joinedload(models.Order.customer),
            joinedload(models.Order.items).joinedload(models.OrderItem.product),
        )
        .filter(models.Order.id == order_id)
        .first()
    )


def create_order(db: Session, order: schemas.OrderCreate) -> models.Order:
    # Verify customer exists
    customer = get_customer(db, order.customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found.")

    # Lock and validate all products in a single pass before any modifications
    total_amount = 0.0
    product_records = {}

    for item in order.items:
        # Use with_for_update() to prevent race conditions
        product = (
            db.query(models.Product)
            .filter(models.Product.id == item.product_id)
            .with_for_update()
            .first()
        )
        if not product:
            raise HTTPException(
                status_code=404,
                detail=f"Product with ID {item.product_id} not found.",
            )
        if product.quantity_in_stock < item.quantity:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Insufficient stock for product '{product.name}' (SKU: {product.sku}). "
                    f"Requested: {item.quantity}, Available: {product.quantity_in_stock}."
                ),
            )
        product_records[item.product_id] = product
        total_amount += product.price * item.quantity

    # Create the order
    db_order = models.Order(customer_id=order.customer_id, total_amount=round(total_amount, 2))
    db.add(db_order)
    db.flush()  # Get the order ID without committing

    # Create order items and reduce stock
    for item in order.items:
        product = product_records[item.product_id]
        db_item = models.OrderItem(
            order_id=db_order.id,
            product_id=item.product_id,
            quantity=item.quantity,
            price_at_purchase=product.price,
        )
        db.add(db_item)
        product.quantity_in_stock -= item.quantity

    db.commit()
    db.refresh(db_order)

    # Reload with relationships
    return get_order(db, db_order.id)


def delete_order(db: Session, order_id: int) -> models.Order:
    db_order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not db_order:
        raise HTTPException(status_code=404, detail="Order not found.")
    # Restore stock when an order is cancelled
    for item in db_order.items:
        product = get_product(db, item.product_id)
        if product:
            product.quantity_in_stock += item.quantity
    db.delete(db_order)
    db.commit()
    return db_order


# ─── Dashboard ───────────────────────────────────────────────────────────────

def get_dashboard_stats(db: Session) -> dict:
    total_products = db.query(models.Product).count()
    total_customers = db.query(models.Customer).count()
    total_orders = db.query(models.Order).count()
    low_stock_products = (
        db.query(models.Product).filter(models.Product.quantity_in_stock <= 5).all()
    )
    return {
        "total_products": total_products,
        "total_customers": total_customers,
        "total_orders": total_orders,
        "low_stock_products": low_stock_products,
    }
