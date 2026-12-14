from pydantic import BaseModel


class CategoryResponse(BaseModel):
    id: int
    name: str
    slug: str
    description: str
    icon_name: str
    is_active: bool
    provider_count: int = 0

    model_config = {"from_attributes": True}
