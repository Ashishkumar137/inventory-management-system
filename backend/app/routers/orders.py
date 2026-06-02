from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import crud, schemas
from app.database import get_db

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.post("", response_model=schemas.OrderResponse, status_code=201)
def create_order(order: schemas.OrderCreate, db: Session = Depends(get_db)):
    """
    Create a new order.
    - Validates all product IDs and customer ID.
    - Checks inventory availability. Returns 400 if stock is insufficient.
    - Automatically reduces product stock and calculates total amount.
    """
    return crud.create_order(db, order)


@router.get("", response_model=List[schemas.OrderResponse])
def list_orders(db: Session = Depends(get_db)):
    """Retrieve all orders with full customer and item details."""
    return crud.get_orders(db)


@router.get("/{order_id}", response_model=schemas.OrderResponse)
def get_order(order_id: int, db: Session = Depends(get_db)):
    """Retrieve order details by ID."""
    order = crud.get_order(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    return order


@router.delete("/{order_id}", response_model=schemas.OrderResponse)
def delete_order(order_id: int, db: Session = Depends(get_db)):
    """
    Cancel/Delete an order.
    Restores product stock for all cancelled order items.
    """
    return crud.delete_order(db, order_id)
