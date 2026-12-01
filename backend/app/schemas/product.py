from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from decimal import Decimal


class ProductBase(BaseModel):
    name: str
    slug: str
    category_id: int
    description: Optional[str] = None
    short_description: Optional[str] = None
    price: Optional[Decimal] = None
    currency: str = "RUB"
    image_url: Optional[str] = None
    gallery_images: Optional[List[str]] = None
    attributes: Optional[Dict[str, Any]] = None
    is_active: bool = True
    is_featured: bool = False
    sort_order: int = 0
    stock_quantity: int = 0


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    category_id: Optional[int] = None
    description: Optional[str] = None
    short_description: Optional[str] = None
    price: Optional[Decimal] = None
    currency: Optional[str] = None
    image_url: Optional[str] = None
    gallery_images: Optional[List[str]] = None
    attributes: Optional[Dict[str, Any]] = None
    is_active: Optional[bool] = None
    is_featured: Optional[bool] = None
    sort_order: Optional[int] = None
    stock_quantity: Optional[int] = None


class ProductRead(ProductBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ProductList(BaseModel):
    items: List[ProductRead]
    total: int
    page: int
    page_size: int
    total_pages: int