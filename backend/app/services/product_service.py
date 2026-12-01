from sqlalchemy import select, func, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from typing import List, Optional
from app.models.product import Product
from app.schemas.product import ProductCreate, ProductUpdate, ProductList


class ProductService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_all(
        self,
        category_id: Optional[int] = None,
        active_only: bool = True,
        featured_only: bool = False,
        page: int = 1,
        page_size: int = 20,
        search: Optional[str] = None,
    ) -> ProductList:
        query = select(Product).options(selectinload(Product.category))
        count_query = select(func.count(Product.id))

        conditions = []
        if active_only:
            conditions.append(Product.is_active == True)
        if featured_only:
            conditions.append(Product.is_featured == True)
        if category_id:
            conditions.append(Product.category_id == category_id)
        if search:
            conditions.append(
                or_(
                    Product.name.ilike(f"%{search}%"),
                    Product.description.ilike(f"%{search}%"),
                )
            )

        if conditions:
            query = query.where(*conditions)
            count_query = count_query.where(*conditions)

        query = query.order_by(Product.sort_order, Product.name)
        total = await self.db.scalar(count_query) or 0

        query = query.offset((page - 1) * page_size).limit(page_size)
        result = await self.db.execute(query)
        items = list(result.scalars().all())

        return ProductList(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=(total + page_size - 1) // page_size,
        )

    async def get_by_id(self, product_id: int) -> Optional[Product]:
        query = select(Product).options(selectinload(Product.category)).where(Product.id == product_id)
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    async def get_by_slug(self, slug: str) -> Optional[Product]:
        query = select(Product).options(selectinload(Product.category)).where(Product.slug == slug)
        result = await self.db.execute(query)
        return result.scalar_one_or_none()

    async def get_featured(self, limit: int = 10) -> List[Product]:
        query = (
            select(Product)
            .options(selectinload(Product.category))
            .where(Product.is_active == True, Product.is_featured == True)
            .order_by(Product.sort_order)
            .limit(limit)
        )
        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def create(self, data: ProductCreate) -> Product:
        product = Product(**data.model_dump())
        self.db.add(product)
        await self.db.flush()
        await self.db.refresh(product)
        return product

    async def update(self, product_id: int, data: ProductUpdate) -> Optional[Product]:
        product = await self.get_by_id(product_id)
        if not product:
            return None
        for key, value in data.model_dump(exclude_unset=True).items():
            setattr(product, key, value)
        await self.db.flush()
        await self.db.refresh(product)
        return product

    async def delete(self, product_id: int) -> bool:
        product = await self.get_by_id(product_id)
        if not product:
            return False
        await self.db.delete(product)
        await self.db.flush()
        return True