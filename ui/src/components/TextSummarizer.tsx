import { useState, useEffect } from 'react'
import { Button } from './ui/button'
import { Textarea } from './ui/textarea'
import { Input } from './ui/input'
import { FileText, Sparkles, Copy, Download, RotateCcw, AlertCircle, ShoppingBag, Edit, Trash2, Eye } from 'lucide-react'
import { API_ENDPOINTS } from '../config/api'

interface ProductInfo {
  name: string
  category: string
  brand?: string
  price?: number
  key_features: string[]
  target_audience?: string
  tone: 'professional' | 'casual' | 'enthusiastic' | 'technical'
  description_length: 'short' | 'medium' | 'long'
}

interface ProductDescription {
  id: string
  product_name: string
  description: string
  generated_at: string
  word_count: number
  product_info: ProductInfo
}

interface ApiResponse {
  id: string
  product_name: string
  description: string
  generated_at: string
  word_count: number
  product_info: ProductInfo
}

interface ApiError {
  detail: string
}

export function ProductDescriptionManager() {
  const [productInfo, setProductInfo] = useState<ProductInfo>({
    name: '',
    category: '',
    brand: '',
    price: undefined,
    key_features: [],
    target_audience: '',
    tone: 'professional',
    description_length: 'medium'
  })
  const [keyFeaturesInput, setKeyFeaturesInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [products, setProducts] = useState<ProductDescription[]>([])
  const [selectedProduct, setSelectedProduct] = useState<ProductDescription | null>(null)
  const [editingProduct, setEditingProduct] = useState<ProductDescription | null>(null)
  const [view, setView] = useState<'generate' | 'list' | 'detail'>('generate')
  const [error, setError] = useState<string | null>(null)

  // Load products on component mount
  useEffect(() => {
    loadProducts()
  }, [])

  const loadProducts = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.GET_PRODUCTS)
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      const data: ProductDescription[] = await response.json()
      setProducts(data)
    } catch (err) {
      console.error('Error loading products:', err)
    }
  }

  const generateDescription = async () => {
    if (!productInfo.name.trim() || !productInfo.category.trim()) return

    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(API_ENDPOINTS.GENERATE_DESCRIPTION, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          product_info: productInfo,
          max_length: 500
        }),
      })

      if (!response.ok) {
        const errorData: ApiError = await response.json()
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`)
      }

      const data: ApiResponse = await response.json()

      const newProduct: ProductDescription = {
        id: data.id,
        product_name: data.product_name,
        description: data.description,
        generated_at: data.generated_at,
        word_count: data.word_count,
        product_info: data.product_info
      }

      setProducts(prev => [newProduct, ...prev])
      setSelectedProduct(newProduct)
      setView('detail')
    } catch (err) {
      console.error('Error generating description:', err)
      setError(err instanceof Error ? err.message : 'Failed to generate description')
    } finally {
      setIsLoading(false)
    }
  }

  const updateProduct = async (productId: string, updates: Partial<ProductDescription>) => {
    try {
      const response = await fetch(API_ENDPOINTS.UPDATE_PRODUCT(productId), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      })

      if (!response.ok) {
        const errorData: ApiError = await response.json()
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`)
      }

      const updatedProduct: ProductDescription = await response.json()

      setProducts(prev => prev.map(p => p.id === productId ? updatedProduct : p))
      if (selectedProduct?.id === productId) {
        setSelectedProduct(updatedProduct)
      }
      if (editingProduct?.id === productId) {
        setEditingProduct(null)
      }
    } catch (err) {
      console.error('Error updating product:', err)
      setError(err instanceof Error ? err.message : 'Failed to update product')
    }
  }

  const deleteProduct = async (productId: string) => {
    try {
      const response = await fetch(API_ENDPOINTS.DELETE_PRODUCT(productId), {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData: ApiError = await response.json()
        throw new Error(errorData.detail || `HTTP error! status: ${response.status}`)
      }

      setProducts(prev => prev.filter(p => p.id !== productId))
      if (selectedProduct?.id === productId) {
        setSelectedProduct(null)
        setView('list')
      }
    } catch (err) {
      console.error('Error deleting product:', err)
      setError(err instanceof Error ? err.message : 'Failed to delete product')
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const downloadDescription = (product: ProductDescription) => {
    const content = `Product: ${product.product_name}\nCategory: ${product.product_info.category}\n\nDescription:\n${product.description}\n\nGenerated on: ${new Date(product.generated_at).toLocaleString()}\nWord count: ${product.word_count}`
    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${product.product_name.replace(/\s+/g, '_')}_description.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const addKeyFeature = () => {
    if (keyFeaturesInput.trim() && !productInfo.key_features.includes(keyFeaturesInput.trim())) {
      setProductInfo(prev => ({
        ...prev,
        key_features: [...prev.key_features, keyFeaturesInput.trim()]
      }))
      setKeyFeaturesInput('')
    }
  }

  const removeKeyFeature = (feature: string) => {
    setProductInfo(prev => ({
      ...prev,
      key_features: prev.key_features.filter(f => f !== feature)
    }))
  }

  const clearForm = () => {
    setProductInfo({
      name: '',
      category: '',
      brand: '',
      price: undefined,
      key_features: [],
      target_audience: '',
      tone: 'professional',
      description_length: 'medium'
    })
    setKeyFeaturesInput('')
    setError(null)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                <ShoppingBag className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Product Description Generator</h1>
                <p className="text-gray-600">Create compelling product descriptions for your e-commerce store</p>
              </div>
            </div>
            <div className="flex space-x-2">
              <Button
                variant={view === 'generate' ? 'default' : 'outline'}
                onClick={() => setView('generate')}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Generate
              </Button>
              <Button
                variant={view === 'list' ? 'default' : 'outline'}
                onClick={() => setView('list')}
              >
                <FileText className="w-4 h-4 mr-2" />
                Manage ({products.length})
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6">
        {view === 'generate' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Product Information Form */}
            <div className="space-y-4">
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Product Information</h2>

                <div className="space-y-4">
                  {/* Product Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Product Name *
                    </label>
                    <Input
                      value={productInfo.name}
                      onChange={(e) => setProductInfo(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g., Wireless Bluetooth Headphones"
                      disabled={isLoading}
                    />
                  </div>

                  {/* Category */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Category *
                    </label>
                    <Input
                      value={productInfo.category}
                      onChange={(e) => setProductInfo(prev => ({ ...prev, category: e.target.value }))}
                      placeholder="e.g., Electronics, Clothing, Home & Garden"
                      disabled={isLoading}
                    />
                  </div>

                  {/* Brand and Price */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Brand (Optional)
                      </label>
                      <Input
                        value={productInfo.brand}
                        onChange={(e) => setProductInfo(prev => ({ ...prev, brand: e.target.value }))}
                        placeholder="e.g., Sony, Nike"
                        disabled={isLoading}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Price (Optional)
                      </label>
                      <Input
                        type="number"
                        value={productInfo.price || ''}
                        onChange={(e) => setProductInfo(prev => ({ ...prev, price: e.target.value ? parseFloat(e.target.value) : undefined }))}
                        placeholder="99.99"
                        disabled={isLoading}
                      />
                    </div>
                  </div>

                  {/* Key Features */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Key Features
                    </label>
                    <div className="flex space-x-2 mb-2">
                      <Input
                        value={keyFeaturesInput}
                        onChange={(e) => setKeyFeaturesInput(e.target.value)}
                        placeholder="Add a key feature..."
                        onKeyPress={(e) => e.key === 'Enter' && addKeyFeature()}
                        disabled={isLoading}
                      />
                      <Button
                        onClick={addKeyFeature}
                        disabled={!keyFeaturesInput.trim() || isLoading}
                        variant="outline"
                      >
                        Add
                      </Button>
                    </div>
                    {productInfo.key_features.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {productInfo.key_features.map((feature, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800"
                          >
                            {feature}
                            <button
                              onClick={() => removeKeyFeature(feature)}
                              className="ml-1 text-blue-600 hover:text-blue-800"
                              disabled={isLoading}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Target Audience */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Target Audience (Optional)
                    </label>
                    <Input
                      value={productInfo.target_audience}
                      onChange={(e) => setProductInfo(prev => ({ ...prev, target_audience: e.target.value }))}
                      placeholder="e.g., Tech enthusiasts, Busy professionals"
                      disabled={isLoading}
                    />
                  </div>

                  {/* Tone and Length */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Tone
                      </label>
                      <div className="space-y-1">
                        {[
                          { value: 'professional' as const, label: 'Professional' },
                          { value: 'casual' as const, label: 'Casual' },
                          { value: 'enthusiastic' as const, label: 'Enthusiastic' },
                          { value: 'technical' as const, label: 'Technical' }
                        ].map((tone) => (
                          <label key={tone.value} className="flex items-center">
                            <input
                              type="radio"
                              value={tone.value}
                              checked={productInfo.tone === tone.value}
                              onChange={(e) => setProductInfo(prev => ({ ...prev, tone: e.target.value as typeof productInfo.tone }))}
                              disabled={isLoading}
                              className="mr-2"
                            />
                            <span className="text-sm">{tone.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Description Length
                      </label>
                      <div className="space-y-1">
                        {[
                          { value: 'short' as const, label: 'Short (50-100 words)' },
                          { value: 'medium' as const, label: 'Medium (100-200 words)' },
                          { value: 'long' as const, label: 'Long (200-300 words)' }
                        ].map((length) => (
                          <label key={length.value} className="flex items-center">
                            <input
                              type="radio"
                              value={length.value}
                              checked={productInfo.description_length === length.value}
                              onChange={(e) => setProductInfo(prev => ({ ...prev, description_length: e.target.value as typeof productInfo.description_length }))}
                              disabled={isLoading}
                              className="mr-2"
                            />
                            <span className="text-sm">{length.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Error Display */}
                {error && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
                    <div className="flex items-start">
                      <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 mr-2 flex-shrink-0" />
                      <div>
                        <p className="text-sm text-red-800 font-medium">Error generating description</p>
                        <p className="text-sm text-red-600 mt-1">{error}</p>
                        {error.includes('WRITER_API_KEY') && (
                          <p className="text-xs text-red-500 mt-2">
                            Make sure the backend API is accessible with a valid Writer API key.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex space-x-2 mt-6">
                  <Button
                    onClick={generateDescription}
                    disabled={!productInfo.name.trim() || !productInfo.category.trim() || isLoading}
                    className="flex-1"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 mr-2" />
                        Generate Description
                      </>
                    )}
                  </Button>

                  <Button
                    variant="outline"
                    onClick={clearForm}
                    disabled={isLoading}
                  >
                    <RotateCcw className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Preview/Empty State */}
            <div className="space-y-4">
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="text-center py-12">
                  <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Product Description Preview</h3>
                  <p className="text-gray-500">
                    Fill out the product information and click "Generate Description" to create compelling product descriptions
                  </p>
                  <div className="mt-4 text-sm text-gray-400">
                    <p>💡 Tip: The more details you provide, the better the description will be!</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {view === 'list' && (
          <div className="space-y-4">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Product Descriptions</h2>

              {products.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Product Descriptions Yet</h3>
                  <p className="text-gray-500">
                    Generate your first product description to get started
                  </p>
                  <Button
                    onClick={() => setView('generate')}
                    className="mt-4"
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate Description
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {products.map((product) => (
                    <div
                      key={product.id}
                      className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">{product.product_name}</h3>
                          <p className="text-sm text-gray-600">{product.product_info.category}</p>
                          <p className="text-sm text-gray-800 mt-2 line-clamp-2">{product.description.substring(0, 150)}...</p>
                          <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                            <span>{product.word_count} words</span>
                            <span>{new Date(product.generated_at).toLocaleDateString()}</span>
                            <span className="capitalize">{product.product_info.tone}</span>
                          </div>
                        </div>
                        <div className="flex space-x-2 ml-4">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedProduct(product)
                              setView('detail')
                            }}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copyToClipboard(product.description)}
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => downloadDescription(product)}
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              if (window.confirm('Are you sure you want to delete this product description?')) {
                                deleteProduct(product.id)
                              }
                            }}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {view === 'detail' && selectedProduct && (
          <div className="space-y-4">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">{selectedProduct.product_name}</h2>
                  <p className="text-sm text-gray-600">{selectedProduct.product_info.category}</p>
                </div>
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(selectedProduct.description)}
                  >
                    <Copy className="w-4 h-4 mr-2" />
                    Copy
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => downloadDescription(selectedProduct)}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingProduct(selectedProduct)}
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setView('list')}
                  >
                    Back to List
                  </Button>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">{selectedProduct.description}</p>
              </div>

              <div className="grid grid-cols-4 gap-4 text-center">
                <div className="bg-blue-50 rounded-lg p-3">
                  <div className="text-xl font-bold text-blue-600">
                    {selectedProduct.word_count}
                  </div>
                  <div className="text-sm text-gray-600">Words</div>
                </div>
                <div className="bg-green-50 rounded-lg p-3">
                  <div className="text-xl font-bold text-green-600 capitalize">
                    {selectedProduct.product_info.tone}
                  </div>
                  <div className="text-sm text-gray-600">Tone</div>
                </div>
                <div className="bg-purple-50 rounded-lg p-3">
                  <div className="text-xl font-bold text-purple-600 capitalize">
                    {selectedProduct.product_info.description_length}
                  </div>
                  <div className="text-sm text-gray-600">Length</div>
                </div>
                <div className="bg-orange-50 rounded-lg p-3">
                  <div className="text-xl font-bold text-orange-600">
                    {new Date(selectedProduct.generated_at).toLocaleDateString()}
                  </div>
                  <div className="text-sm text-gray-600">Created</div>
                </div>
              </div>
            </div>

            {/* Product Information */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Product Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-sm font-medium text-gray-700">Name:</span>
                  <p className="text-sm text-gray-900">{selectedProduct.product_name}</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-700">Category:</span>
                  <p className="text-sm text-gray-900">{selectedProduct.product_info.category}</p>
                </div>
                {selectedProduct.product_info.brand && (
                  <div>
                    <span className="text-sm font-medium text-gray-700">Brand:</span>
                    <p className="text-sm text-gray-900">{selectedProduct.product_info.brand}</p>
                  </div>
                )}
                {selectedProduct.product_info.price && (
                  <div>
                    <span className="text-sm font-medium text-gray-700">Price:</span>
                    <p className="text-sm text-gray-900">${selectedProduct.product_info.price}</p>
                  </div>
                )}
                {selectedProduct.product_info.target_audience && (
                  <div className="col-span-2">
                    <span className="text-sm font-medium text-gray-700">Target Audience:</span>
                    <p className="text-sm text-gray-900">{selectedProduct.product_info.target_audience}</p>
                  </div>
                )}
                {selectedProduct.product_info.key_features.length > 0 && (
                  <div className="col-span-2">
                    <span className="text-sm font-medium text-gray-700">Key Features:</span>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {selectedProduct.product_info.key_features.map((feature, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800"
                        >
                          {feature}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Edit Modal would go here - simplified for now */}
        {editingProduct && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Edit Product Description</h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Product Name
                  </label>
                  <Input
                    value={editingProduct.product_name}
                    onChange={(e) => setEditingProduct(prev => prev ? { ...prev, product_name: e.target.value } : null)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <Textarea
                    value={editingProduct.description}
                    onChange={(e) => setEditingProduct(prev => prev ? { ...prev, description: e.target.value } : null)}
                    rows={6}
                  />
                </div>
              </div>

              <div className="flex space-x-2 mt-6">
                <Button
                  onClick={() => {
                    if (editingProduct) {
                      updateProduct(editingProduct.id, {
                        product_name: editingProduct.product_name,
                        description: editingProduct.description
                      })
                    }
                  }}
                >
                  Save Changes
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setEditingProduct(null)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
} 