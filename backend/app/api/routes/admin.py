from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from pydantic import BaseModel

from app.core.database import get_db
from app.api.deps import get_current_admin
from app.services.category_service import CategoryService
from app.services.product_service import ProductService
from app.schemas.category import CategoryRead, CategoryCreate, CategoryUpdate
from app.schemas.product import ProductRead, ProductCreate, ProductUpdate, ProductList
from app.models.user import User

router = APIRouter(prefix="/admin", tags=["Admin"])


# ===== Auth =====

class AdminLoginRequest(BaseModel):
    password: str


class AdminLoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


@router.post("/login", response_model=AdminLoginResponse)
async def admin_login(request: AdminLoginRequest):
    """Admin panel login with password."""
    from app.core.config import settings
    from app.core.security import create_webapp_token

    if request.password != settings.admin_password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный пароль",
        )

    # Create a special admin token (user_id = 0 for admin session)
    token = create_webapp_token(0, settings.bot_token)
    return AdminLoginResponse(access_token=token)


# ===== Categories =====

@router.get("/categories", response_model=List[CategoryRead])
async def admin_list_categories(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin),
):
    """Get all categories (including inactive) for admin."""
    service = CategoryService(db)
    return await service.get_all(active_only=False)


@router.post("/categories", response_model=CategoryRead, status_code=status.HTTP_201_CREATED)
async def admin_create_category(
    data: CategoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin),
):
    """Create new category."""
    service = CategoryService(db)
    return await service.create(data)


@router.patch("/categories/{category_id}", response_model=CategoryRead)
async def admin_update_category(
    category_id: int,
    data: CategoryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin),
):
    """Update category."""
    service = CategoryService(db)
    category = await service.update(category_id, data)
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
    return category


@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def admin_delete_category(
    category_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin),
):
    """Delete category."""
    service = CategoryService(db)
    success = await service.delete(category_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")


# ===== Products =====

@router.get("/products", response_model=ProductList)
async def admin_list_products(
    category_id: Optional[int] = None,
    page: int = 1,
    page_size: int = 50,
    active_only: bool = False,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin),
):
    """Get all products for admin (with pagination)."""
    service = ProductService(db)
    return await service.get_all(
        category_id=category_id,
        page=page,
        page_size=page_size,
        active_only=active_only,
    )


@router.post("/products", response_model=ProductRead, status_code=status.HTTP_201_CREATED)
async def admin_create_product(
    data: ProductCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin),
):
    """Create new product."""
    service = ProductService(db)
    return await service.create(data)


@router.get("/products/{product_id}", response_model=ProductRead)
async def admin_get_product(
    product_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin),
):
    """Get product by ID."""
    service = ProductService(db)
    product = await service.get_by_id(product_id)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return product


@router.patch("/products/{product_id}", response_model=ProductRead)
async def admin_update_product(
    product_id: int,
    data: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin),
):
    """Update product."""
    service = ProductService(db)
    product = await service.update(product_id, data)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return product


@router.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def admin_delete_product(
    product_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_admin),
):
    """Delete product."""
    service = ProductService(db)
    success = await service.delete(product_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")


# ===== Image Upload =====

@router.post("/upload-image")
async def admin_upload_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_admin),
):
    """Upload product/category image."""
    import os
    import uuid
    from pathlib import Path

    # Validate file type
    allowed_types = {"image/jpeg", "image/png", "image/webp"}
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Неподдерживаемый формат. Используйте JPEG, PNG или WebP",
        )

    # Create upload directory
    upload_dir = Path("uploads")
    upload_dir.mkdir(exist_ok=True)

    # Generate unique filename
    ext = file.filename.split(".")[-1].lower()
    filename = f"{uuid.uuid4().hex}.{ext}"
    filepath = upload_dir / filename

    # Save file
    content = await file.read()
    with open(filepath, "wb") as f:
        f.write(content)

    # Return URL (relative to backend)
    return {"url": f"/uploads/{filename}", "filename": filename}