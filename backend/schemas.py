from datetime import datetime
from pydantic import BaseModel, EmailStr, Field, ConfigDict


class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class DocumentResponse(BaseModel):

    id: int
    filename: str
    file_size: int
    content_type: str
    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )


class DownloadResponse(BaseModel):

    download_url: str
    expires_in: int


class DocumentStats(BaseModel):

    total_documents: int
    total_storage_bytes: int