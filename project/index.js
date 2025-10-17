const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const PRODUCTS_FILE = path.join(__dirname, 'products.json');

app.use(express.json());

// Helper function to read products from file
function readProducts() {
  try {
    if (!fs.existsSync(PRODUCTS_FILE)) {
      fs.writeFileSync(PRODUCTS_FILE, JSON.stringify([]));
      return [];
    }
    const data = fs.readFileSync(PRODUCTS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading products:', error);
    return [];
  }
}

// Helper function to write products to file
function writeProducts(products) {
  try {
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2));
    return true;
  } catch (error) {
    console.error('Error writing products:', error);
    return false;
  }
}

// GET /products - Return all products
app.get('/products', (req, res) => {
  const products = readProducts();
  res.json(products);
});

// GET /products/instock - Return only products in stock
app.get('/products/instock', (req, res) => {
  const products = readProducts();
  const inStockProducts = products.filter(product => product.inStock === true);
  res.json(inStockProducts);
});

// POST /products - Create a new product
app.post('/products', (req, res) => {
  const { name, price, inStock } = req.body;

  // Validate input
  if (!name || price === undefined || inStock === undefined) {
    return res.status(400).json({
      error: 'Missing required fields: name, price, and inStock are required'
    });
  }

  if (typeof name !== 'string' || typeof price !== 'number' || typeof inStock !== 'boolean') {
    return res.status(400).json({
      error: 'Invalid data types: name must be string, price must be number, inStock must be boolean'
    });
  }

  const products = readProducts();

  // Generate new ID
  const newId = products.length > 0
    ? Math.max(...products.map(p => p.id)) + 1
    : 1;

  const newProduct = {
    id: newId,
    name,
    price,
    inStock
  };

  products.push(newProduct);

  if (writeProducts(products)) {
    res.status(201).json(newProduct);
  } else {
    res.status(500).json({ error: 'Failed to save product' });
  }
});

// PUT /products/:id - Update an existing product
app.put('/products/:id', (req, res) => {
  const id = parseInt(req.params.id);

  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid product ID' });
  }

  const products = readProducts();
  const productIndex = products.findIndex(p => p.id === id);

  if (productIndex === -1) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const { name, price, inStock } = req.body;

  // Validate data types if provided
  if (name !== undefined && typeof name !== 'string') {
    return res.status(400).json({ error: 'Invalid data type: name must be string' });
  }
  if (price !== undefined && typeof price !== 'number') {
    return res.status(400).json({ error: 'Invalid data type: price must be number' });
  }
  if (inStock !== undefined && typeof inStock !== 'boolean') {
    return res.status(400).json({ error: 'Invalid data type: inStock must be boolean' });
  }

  // Update only provided fields
  if (name !== undefined) products[productIndex].name = name;
  if (price !== undefined) products[productIndex].price = price;
  if (inStock !== undefined) products[productIndex].inStock = inStock;

  if (writeProducts(products)) {
    res.json(products[productIndex]);
  } else {
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// DELETE /products/:id - Delete a product
app.delete('/products/:id', (req, res) => {
  const id = parseInt(req.params.id);

  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid product ID' });
  }

  const products = readProducts();
  const productIndex = products.findIndex(p => p.id === id);

  if (productIndex === -1) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const deletedProduct = products[productIndex];
  products.splice(productIndex, 1);

  if (writeProducts(products)) {
    res.json({
      message: 'Product deleted successfully',
      product: deletedProduct
    });
  } else {
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
