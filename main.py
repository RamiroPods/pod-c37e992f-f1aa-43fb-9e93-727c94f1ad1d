from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from writerai import Writer
import os
import json
from datetime import datetime
from typing import Optional, List, Dict, Any
from uuid import uuid4

# Initialize FastAPI app
app = FastAPI(title="Product Description Generator API", version="1.0.0")

# Get CORS origins from environment variable or use defaults
cors_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173,http://localhost:5174").split(",")

# Add CORS middleware to allow frontend connections
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Writer client
# You'll need to set your WRITER_API_KEY environment variable
writer_client = Writer(
    api_key=os.getenv("WRITER_API_KEY")
)

# Data storage file
DATA_FILE = "products.json"

# Ensure data file exists
if not os.path.exists(DATA_FILE):
    with open(DATA_FILE, 'w') as f:
        json.dump([], f)

# Helper functions for data persistence
def load_products() -> List[Dict[str, Any]]:
    try:
        with open(DATA_FILE, 'r') as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return []

def save_products(products: List[Dict[str, Any]]) -> None:
    with open(DATA_FILE, 'w') as f:
        json.dump(products, f, indent=2, default=str)

# Pydantic models for request/response
class ProductInfo(BaseModel):
    name: str
    category: str
    brand: Optional[str] = None
    price: Optional[float] = None
    key_features: List[str] = []
    target_audience: Optional[str] = None
    tone: Optional[str] = "professional"  # professional, casual, enthusiastic, technical
    description_length: Optional[str] = "medium"  # short, medium, long

class ProductDescriptionRequest(BaseModel):
    product_info: ProductInfo
    max_length: Optional[int] = None

class ProductDescriptionResponse(BaseModel):
    id: str
    product_name: str
    description: str
    generated_at: datetime
    word_count: int
    product_info: ProductInfo

class ProductUpdateRequest(BaseModel):
    product_name: Optional[str] = None
    description: Optional[str] = None
    product_info: Optional[ProductInfo] = None

class HealthResponse(BaseModel):
    status: str
    message: str

# Helper function to count words
def count_words(text: str) -> int:
    return len(text.strip().split())

def create_product_description_prompt(product_info: ProductInfo) -> str:
    """Create a detailed prompt for product description generation"""
    prompt = f"""Write a compelling product description for the following product:

Product Name: {product_info.name}
Category: {product_info.category}
"""

    if product_info.brand:
        prompt += f"Brand: {product_info.brand}\n"

    if product_info.price:
        prompt += f"Price: ${product_info.price}\n"

    if product_info.key_features:
        prompt += f"Key Features: {', '.join(product_info.key_features)}\n"

    if product_info.target_audience:
        prompt += f"Target Audience: {product_info.target_audience}\n"

    # Tone instructions
    tone_instructions = {
        "professional": "Write in a professional, informative tone suitable for business customers.",
        "casual": "Write in a friendly, conversational tone that feels approachable and relatable.",
        "enthusiastic": "Write with excitement and energy, highlighting the benefits enthusiastically.",
        "technical": "Write with technical details and specifications, focusing on performance metrics."
    }

    prompt += f"""
Tone: {tone_instructions.get(product_info.tone, tone_instructions['professional'])}

Length: {product_info.description_length} (short: 50-100 words, medium: 100-200 words, long: 200-300 words)

Please write a product description that:
1. Starts with a compelling hook
2. Highlights the key benefits and features
3. Addresses the target audience's needs
4. Includes a call-to-action
5. Uses persuasive, engaging language

Product Description:"""

    return prompt

# Health check endpoint
@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint to verify the API is running"""
    return HealthResponse(
        status="healthy",
        message="Product Description Generator API is running"
    )

# Generate product description endpoint
@app.post("/api/generate-description", response_model=ProductDescriptionResponse)
async def generate_product_description(request: ProductDescriptionRequest):
    """
    Generate a compelling product description using Writer AI
    """
    try:
        # Validate input
        if not request.product_info.name.strip():
            raise HTTPException(status_code=400, detail="Product name cannot be empty")

        if not request.product_info.category.strip():
            raise HTTPException(status_code=400, detail="Product category cannot be empty")

        # Create the prompt
        prompt = create_product_description_prompt(request.product_info)

        # Determine max tokens based on desired length
        max_tokens = {
            "short": 150,
            "medium": 300,
            "long": 500
        }.get(request.product_info.description_length, 300)

        if request.max_length:
            max_tokens = min(max_tokens, request.max_length)

        # Call Writer AI for description generation
        response = writer_client.chat.chat(
            model="palmyra-x-004",
            messages=[
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            max_tokens=max_tokens,
            temperature=0.7  # Higher temperature for more creative descriptions
        )

        # Extract the description from the response
        description = response.choices[0].message.content.strip()

        # Count words
        word_count = count_words(description)

        # Create response
        product_response = ProductDescriptionResponse(
            id=str(uuid4()),
            product_name=request.product_info.name,
            description=description,
            generated_at=datetime.now(),
            word_count=word_count,
            product_info=request.product_info
        )

        # Save to storage
        products = load_products()
        products.append(product_response.dict())
        save_products(products)

        return product_response

    except Exception as e:
        # Handle Writer API errors or other exceptions
        if "api_key" in str(e).lower():
            raise HTTPException(
                status_code=401,
                detail="Writer API key not configured. Please set WRITER_API_KEY environment variable."
            )
        elif "rate limit" in str(e).lower():
            raise HTTPException(
                status_code=429,
                detail="Rate limit exceeded. Please try again later."
            )
        else:
            raise HTTPException(
                status_code=500,
                detail=f"Error generating product description: {str(e)}"
            )

# Get all product descriptions
@app.get("/api/products")
async def get_products():
    """Get all saved product descriptions"""
    try:
        products = load_products()
        # Convert string dates back to datetime objects for JSON serialization
        for product in products:
            if 'generated_at' in product and isinstance(product['generated_at'], str):
                product['generated_at'] = datetime.fromisoformat(product['generated_at'])
        return products
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error retrieving products: {str(e)}"
        )

# Get specific product description
@app.get("/api/products/{product_id}")
async def get_product(product_id: str):
    """Get a specific product description by ID"""
    try:
        products = load_products()
        product = next((p for p in products if p['id'] == product_id), None)
        if not product:
            raise HTTPException(status_code=404, detail="Product not found")

        # Convert string date back to datetime
        if 'generated_at' in product and isinstance(product['generated_at'], str):
            product['generated_at'] = datetime.fromisoformat(product['generated_at'])

        return product
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error retrieving product: {str(e)}"
        )

# Update product description
@app.put("/api/products/{product_id}")
async def update_product(product_id: str, request: ProductUpdateRequest):
    """Update a product description"""
    try:
        products = load_products()
        product_index = next((i for i, p in enumerate(products) if p['id'] == product_id), None)

        if product_index is None:
            raise HTTPException(status_code=404, detail="Product not found")

        product = products[product_index]

        # Update fields
        if request.product_name is not None:
            product['product_name'] = request.product_name
        if request.description is not None:
            product['description'] = request.description
            product['word_count'] = count_words(request.description)
        if request.product_info is not None:
            product['product_info'] = request.product_info.dict()

        # Save updated products
        save_products(products)
        return product

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error updating product: {str(e)}"
        )

# Delete product description
@app.delete("/api/products/{product_id}")
async def delete_product(product_id: str):
    """Delete a product description"""
    try:
        products = load_products()
        product_index = next((i for i, p in enumerate(products) if p['id'] == product_id), None)

        if product_index is None:
            raise HTTPException(status_code=404, detail="Product not found")

        deleted_product = products.pop(product_index)
        save_products(products)

        return {"message": "Product deleted successfully", "product": deleted_product}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error deleting product: {str(e)}"
        )

# Additional endpoint to get API info
@app.get("/api/info")
async def get_api_info():
    """Get information about the API"""
    return {
        "name": "Product Description Generator API",
        "version": "1.0.0",
        "description": "AI-powered product description generation for e-commerce using Writer SDK",
        "endpoints": {
            "/health": "Health check",
            "/api/generate-description": "Generate product description (POST)",
            "/api/products": "Get all products (GET)",
            "/api/products/{id}": "Get specific product (GET)",
            "/api/products/{id}": "Update product (PUT)",
            "/api/products/{id}": "Delete product (DELETE)",
            "/api/info": "API information"
        },
        "supported_tones": ["professional", "casual", "enthusiastic", "technical"],
        "supported_lengths": ["short", "medium", "long"]
    }

# Mount static files from UI dist folder (must be last to avoid conflicts with API routes)
app.mount("/", StaticFiles(directory="ui/dist", html=True), name="static")

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    host = os.getenv("HOST", "0.0.0.0")
    uvicorn.run(app, host=host, port=port)