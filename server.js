const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
const { v4: uuidv4 } = require('uuid');
const mongoose = require('mongoose');

const cors = require('cors');
app.use(cors());

const multer = require('multer');

// Create uploads folder if not exists
const uploadsDir = path.join(__dirname, 'uploads/purchases');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ storage });

// Increase body-parser limit for base64 invoices
app.use(express.json({ limit: '50mb' }));

app.use(express.static(__dirname));

// Redirect root path to login page
app.get('/', (req, res) => {
  res.redirect('/login.html');
});

// Connect to MongoDB
const connectDB = require('./config/database');
connectDB();

// Import models
const User = require('./models/User');
const Shop = require('./models/Shop');
const Client = require('./models/Client');
const Purchase = require('./models/Purchase');
const LoginLog = require('./models/LoginLog');

// Helper function to map old roles to new roles
function mapRole(oldRole) {
  const roleMap = {
    'superadmin': 'grandadmin',
    'master-admin': 'masteradmin',
    'admin': 'shopmanager',
    'branch': 'shopuser'
  };
  return roleMap[oldRole] || oldRole;
}

// Helper function to map new roles to old roles (for backward compatibility)
function mapRoleBackward(newRole) {
  const roleMap = {
    'grandadmin': 'superadmin',
    'masteradmin': 'master-admin',
    'shopmanager': 'admin',
    'shopuser': 'branch'
  };
  return roleMap[newRole] || newRole;
}

// Middleware for authorization
function authorize(roles = []) {
  return async (req, res, next) => {
    const userRole = req.headers['x-user-role'];
    console.log(`Authorization check: User role '${userRole}', Required roles: [${roles.join(', ')}]`);

    if (!userRole) {
      return res.status(401).json({ success: false, error: 'Unauthorized: No role provided', details: 'The x-user-role header is missing.' });
    }

    // Map old roles to new roles for authorization
    const mappedRole = mapRole(userRole);
    const mappedRequiredRoles = roles.map(r => mapRole(r));

    if (roles.length && !mappedRequiredRoles.includes(mappedRole)) {
      return res.status(403).json({ success: false, error: 'Forbidden: Insufficient permissions', details: `Your role '${userRole}' is not authorized for this action.` });
    }
    next();
  };
}

// --- AUTHENTICATION ---
app.post('/api/login', async (req, res) => {
  try {
  const { username, password } = req.body;
    let user = await User.findOne({ username: username.toLowerCase(), isActive: true });
    
    // Handle migration from masteradmin to admin
    if (!user && username.toLowerCase() === 'masteradmin') {
      user = await User.findOne({ username: 'admin', isActive: true });
    }

  if (user && user.password === password) {
    // On successful login, log the attempt
      await LoginLog.create({
        username: user.username,
      role: user.role,
        shopId: user.shopId || null,
        timestamp: new Date(),
        status: 'success',
        ipAddress: req.ip
      });

      // Return user with backward-compatible role name
      const responseRole = mapRoleBackward(user.role);
      const shop = user.shopId ? await Shop.findById(user.shopId) : null;
      const shopIdString = shop ? shop.shopId : null;

      return res.json({ 
        success: true, 
        user: { 
          username: user.username, 
          role: responseRole, 
          branch: shopIdString,
          shopId: shopIdString
        } 
      });
  } else {
    // On failed login, log the attempt
      await LoginLog.create({
      username: username,
        role: 'unknown',
        shopId: null,
        timestamp: new Date(),
        status: 'failure',
        ipAddress: req.ip
      });
    return res.status(401).json({ success: false, error: 'Invalid username or password' });
    }
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// --- LOGIN ACTIVITY LOGS ---
app.post('/api/login-logs', async (req, res) => {
  try {
    const logEntry = req.body;
    if (!logEntry.username || !logEntry.timestamp || !logEntry.status) {
        return res.status(400).json({ success: false, error: 'Missing required log fields' });
    }
    
    const shop = logEntry.branch ? await Shop.findOne({ shopId: logEntry.branch }) : null;
    const log = await LoginLog.create({
      username: logEntry.username,
      role: mapRole(logEntry.role || 'unknown'),
      shopId: shop ? shop._id : null,
      timestamp: new Date(logEntry.timestamp),
      status: logEntry.status,
      ipAddress: req.ip
    });
    
    res.json({ success: true, id: log._id.toString() });
  } catch (error) {
    console.error('Login log error:', error);
    res.status(500).json({ success: false, error: 'Failed to log login attempt' });
  }
});

app.get('/api/login-logs', authorize(['superadmin']), async (req, res) => {
  try {
    const logs = await LoginLog.find().sort({ timestamp: -1 }).populate('shopId', 'name shopId');
    res.json(logs.map(log => ({
      id: log._id.toString(),
      username: log.username,
      role: mapRoleBackward(log.role),
      branch: log.shopId ? log.shopId.shopId : null,
      timestamp: log.timestamp.toISOString(),
      status: log.status
    })));
  } catch (error) {
    console.error('Get login logs error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch login logs' });
  }
});

// --- USERS ---
app.get('/api/users', authorize(['superadmin', 'master-admin']), async (req, res) => {
  try {
    const users = await User.find({ isActive: true }).populate('shopId', 'name shopId');
    const usersObj = {};
    users.forEach(user => {
      const shop = user.shopId;
      usersObj[user.username] = {
        password: user.password,
        role: mapRoleBackward(user.role),
        branch: shop ? shop.shopId : null,
        createdAt: user.createdAt.toISOString(),
        createdBy: user.createdBy || null
      };
    });
    res.json(usersObj);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch users' });
  }
});

app.post('/api/users', authorize(['superadmin', 'master-admin']), async (req, res) => {
  try {
  const { username, password, role, branch, createdBy } = req.body;
  if (!username || !password || !role) {
    return res.status(400).json({ success: false, error: 'Username, password, and role are required' });
  }

    const existingUser = await User.findOne({ username: username.toLowerCase() });
    if (existingUser) {
    return res.status(409).json({ success: false, error: 'User with this username already exists' });
  }

    const mappedRole = mapRole(role);
    let shop = null;
    if (branch) {
      shop = await Shop.findOne({ shopId: branch });
      if (!shop) {
        return res.status(404).json({ success: false, error: 'Shop not found' });
      }
    }

    const userData = {
      username: username.toLowerCase(),
      password,
      role: mappedRole,
      shopId: shop ? shop._id : null,
      createdAt: new Date(),
      createdBy: createdBy || null
    };

    // Special handling for grandadmin creation
    if (mappedRole === 'grandadmin' && username.toLowerCase() !== 'grandadmin') {
      userData.createdBy = createdBy || req.headers['x-username'] || null;
    }

    await User.create(userData);
    res.status(201).json({ success: true, message: 'User created successfully' });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ success: false, error: 'Failed to create user' });
  }
});

app.put('/api/users/:username', authorize(['superadmin', 'master-admin']), async (req, res) => {
  try {
  const { username } = req.params;
    const { password, role, branch, newUsername } = req.body;
  const loggedInUsername = req.headers['x-username'];

    const user = await User.findOne({ username: username.toLowerCase(), isActive: true });
    if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

    // Restrict editing grandadmins
    if (user.role === 'grandadmin' && username.toLowerCase() !== 'grandadmin') {
      if (loggedInUsername !== 'grandadmin' && user.createdBy !== loggedInUsername) {
        return res.status(403).json({ success: false, error: 'You are not allowed to edit this grandadmin.' });
      }
    }
    if (user.role === 'grandadmin' && username.toLowerCase() === 'grandadmin') {
      if (loggedInUsername !== 'grandadmin') {
        return res.status(403).json({ success: false, error: 'You are not allowed to edit the original grandadmin.' });
      }
    }

    // Update password if provided (must be non-empty)
    if (password && password.trim() !== '') {
      user.password = password.trim();
    }

    // Update role if user is grandadmin
    const userRole = req.headers['x-user-role'];
    if (mapRole(userRole) === 'grandadmin' && role) {
      user.role = mapRole(role);
    }

    // Update shop if provided
  if (branch !== undefined) {
      if (branch) {
        const shop = await Shop.findOne({ shopId: branch.toLowerCase(), isActive: true });
        if (!shop) {
          return res.status(404).json({ success: false, error: 'Shop not found' });
        }
        user.shopId = shop._id;
      } else {
        user.shopId = null;
      }
    }

    // Handle username change
    if (newUsername && newUsername.toLowerCase() !== username.toLowerCase()) {
      const existingUser = await User.findOne({ username: newUsername.toLowerCase() });
      if (existingUser) {
          return res.status(409).json({ success: false, error: 'New username already exists.' });
      }
      user.username = newUsername.toLowerCase();
    }

    await user.save();
    const shop = user.shopId ? await Shop.findById(user.shopId) : null;
    res.json({ 
      success: true, 
      message: 'User updated successfully', 
      user: {
        username: user.username,
        role: mapRoleBackward(user.role),
        branch: shop ? shop.shopId : null
      }
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ success: false, error: 'Failed to update user' });
  }
});

app.delete('/api/users/:username', authorize(['superadmin']), async (req, res) => {
  try {
  const { username } = req.params;
  const loggedInUsername = req.headers['x-username'];

    if (username.toLowerCase() === 'grandadmin' || username.toLowerCase() === 'masteradmin') {
      return res.status(403).json({ success: false, error: 'Protected system user account cannot be deleted.' });
  }

    const user = await User.findOne({ username: username.toLowerCase(), isActive: true });
    if (!user) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

    // Restrict deleting grandadmins
    if (user.role === 'grandadmin' && username.toLowerCase() !== 'grandadmin') {
      if (loggedInUsername !== 'grandadmin' && user.createdBy !== loggedInUsername) {
        return res.status(403).json({ success: false, error: 'You are not allowed to delete this grandadmin.' });
      }
    }
    if (user.role === 'grandadmin' && username.toLowerCase() === 'grandadmin') {
      return res.status(403).json({ success: false, error: 'The original grandadmin cannot be deleted.' });
    }

    // Soft delete by setting isActive to false
    user.isActive = false;
    await user.save();

    res.json({ success: true, message: 'User archived and deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ success: false, error: 'Failed to delete user' });
  }
});

// --- SHOPS (BRANCHES) ---
app.get('/api/branches', authorize(['superadmin', 'master-admin', 'admin', 'branch']), async (req, res) => {
  try {
    const shops = await Shop.find({ isActive: true });
    const shopsObj = {};
    shops.forEach(shop => {
      shopsObj[shop.shopId] = {
        name: shop.name,
        location: shop.location
      };
    });
    res.json(shopsObj);
  } catch (error) {
    console.error('Get shops error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch shops' });
  }
});

app.put('/api/branches/:branchId', authorize(['superadmin', 'master-admin']), async (req, res) => {
  try {
  const { branchId } = req.params;
  const { name, location } = req.body;
  if (!name || !location) {
      return res.status(400).json({ success: false, error: 'Shop name and location are required' });
    }

    let shop = await Shop.findOne({ shopId: branchId.toLowerCase() });
    if (shop) {
      // Update existing shop
      shop.name = name;
      shop.location = location;
      await shop.save();
    } else {
      // Create new shop
      shop = await Shop.create({
        name,
        location,
        shopId: branchId.toLowerCase(),
        isActive: true
      });
    }

    res.json({ success: true, message: 'Shop saved successfully', branch: {
      name: shop.name,
      location: shop.location
    }});
  } catch (error) {
    console.error('Save shop error:', error);
    res.status(500).json({ success: false, error: 'Failed to save shop' });
  }
});

app.delete('/api/branches/:branchId', authorize(['superadmin', 'master-admin']), async (req, res) => {
  try {
  const { branchId } = req.params;
    const shop = await Shop.findOne({ shopId: branchId.toLowerCase(), isActive: true });
    if (!shop) {
      return res.status(404).json({ success: false, error: 'Shop not found' });
    }

    // Archive shop
    shop.isActive = false;
    await shop.save();

    // Archive ALL associated users
    const usersResult = await User.updateMany(
      { shopId: shop._id },
      { isActive: false }
    );

    // Archive ALL associated clients
    const clientsResult = await Client.updateMany(
      { shopId: shop._id },
      { isActive: false }
    );

    // Archive ALL associated purchases
    const purchasesResult = await Purchase.updateMany(
      { shopId: shop._id },
      { isActive: false }
    );

    res.json({ 
      success: true, 
      message: `Shop and all associated data archived successfully. Users: ${usersResult.modifiedCount}, Clients: ${clientsResult.modifiedCount}, Purchases: ${purchasesResult.modifiedCount}` 
    });
  } catch (error) {
    console.error('Delete shop error:', error);
    res.status(500).json({ success: false, error: 'Failed to delete shop', details: error.message });
  }
});

// --- CLIENTS ---
app.get('/api/clients', authorize(['superadmin', 'master-admin', 'admin', 'branch']), async (req, res) => {
  try {
    const clients = await Client.find({ isActive: true }).populate('shopId', 'shopId');
    const clientsObj = {};
    clients.forEach(client => {
      const shopId = client.shopId ? client.shopId.shopId : 'unknown';
      if (!clientsObj[shopId]) {
        clientsObj[shopId] = [];
      }
      clientsObj[shopId].push({
        id: client._id.toString(),
        name: client.name,
        phoneNumber: client.phoneNumber
      });
    });
    res.json(clientsObj);
  } catch (error) {
    console.error('Get clients error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch clients' });
  }
});

app.post('/api/clients', authorize(['superadmin', 'master-admin', 'admin']), async (req, res) => {
  try {
    const { branchId, client, clients, replaceAll } = req.body;

  if (!branchId) {
    return res.status(400).json({ success: false, error: 'Branch ID is required' });
  }

    const shop = await Shop.findOne({ shopId: branchId.toLowerCase() });
    if (!shop) {
      return res.status(404).json({ success: false, error: 'Shop not found' });
    }

    // Handle single client addition
  if (client && typeof client === 'object') {
    const { name, phoneNumber } = client;
    if (!name || !phoneNumber) {
      return res.status(400).json({ success: false, error: 'Client name and phone number are required' });
    }

      try {
        const newClient = await Client.create({
          name,
          phoneNumber,
          shopId: shop._id
        });
        return res.json({ success: true, client: {
          id: newClient._id.toString(),
          name: newClient.name,
          phoneNumber: newClient.phoneNumber
        }});
      } catch (error) {
        if (error.code === 11000) {
          return res.status(409).json({ success: false, error: 'A client with this phone number already exists in this shop.' });
        }
        throw error;
      }
    }

    // Handle bulk client addition
    if (Array.isArray(clients)) {
      if (replaceAll === true) {
        // Archive all existing clients for this shop
        await Client.updateMany({ shopId: shop._id }, { isActive: false });
        
        // Create new clients
        const newClients = await Client.insertMany(
          clients.map(c => ({
            name: c.name,
            phoneNumber: c.phoneNumber,
            shopId: shop._id
          }))
        );
        return res.json({ success: true, replaced: true, count: newClients.length });
      }

      // Add only new unique clients (only check active clients)
      const existingClients = await Client.find({ shopId: shop._id, isActive: true });
      const existingPhones = new Set(existingClients.map(c => c.phoneNumber));
      const existingNames = new Set(existingClients.map(c => c.name.toLowerCase()));

    let addedCount = 0;
      for (const c of clients) {
      const clientNameLower = (c.name || '').toLowerCase();
      const clientPhone = c.phoneNumber;

        if (!existingNames.has(clientNameLower) && !existingPhones.has(clientPhone)) {
          try {
            await Client.create({
              name: c.name,
              phoneNumber: c.phoneNumber,
              shopId: shop._id
            });
            existingNames.add(clientNameLower);
            existingPhones.add(clientPhone);
        addedCount++;
          } catch (error) {
            // Skip duplicates
            if (error.code !== 11000) throw error;
          }
        }
      }

    return res.json({ success: true, addedCount: addedCount });
  }

    return res.status(400).json({ success: false, error: 'Invalid client data payload. Expected "client" object or "clients" array.' });
  } catch (error) {
    console.error('Save client error:', error);
    res.status(500).json({ success: false, error: 'Failed to save client' });
  }
});

// Update single client
app.put('/api/clients/:clientId', authorize(['superadmin', 'master-admin', 'admin']), async (req, res) => {
  try {
    const { clientId } = req.params;
    const { name, phoneNumber } = req.body;
    
    if (!name || !phoneNumber) {
      return res.status(400).json({ success: false, error: 'Client name and phone number are required' });
    }

    const client = await Client.findById(clientId);
    if (!client || !client.isActive) {
      return res.status(404).json({ success: false, error: 'Client not found' });
    }

    // Check for duplicate phone number (only among active clients in same shop)
    const existingClient = await Client.findOne({ 
      shopId: client.shopId, 
      phoneNumber: phoneNumber,
      isActive: true,
      _id: { $ne: clientId }
    });
    
    if (existingClient) {
      return res.status(409).json({ success: false, error: 'A client with this phone number already exists in this shop.' });
    }

    client.name = name;
    client.phoneNumber = phoneNumber;
    await client.save();

    res.json({ 
      success: true, 
      client: {
        id: client._id.toString(),
        name: client.name,
        phoneNumber: client.phoneNumber
      }
    });
  } catch (error) {
    console.error('Update client error:', error);
    res.status(500).json({ success: false, error: 'Failed to update client', details: error.message });
  }
});

app.delete('/api/clients/:branchId/:index', authorize(['superadmin', 'master-admin', 'admin']), async (req, res) => {
  try {
    const { branchId, index } = req.params;
    const shop = await Shop.findOne({ shopId: branchId.toLowerCase() });
    if (!shop) {
      return res.status(404).json({ success: false, error: 'Shop not found' });
    }

    if (index === 'all') {
      // Soft delete all clients for this shop
      await Client.updateMany({ shopId: shop._id }, { isActive: false });
      return res.json({ success: true, message: `All clients for shop ${branchId} archived.` });
    }

    const clients = await Client.find({ shopId: shop._id, isActive: true }).sort({ createdAt: 1 });
    const clientIndex = parseInt(index, 10);
    if (isNaN(clientIndex) || clientIndex < 0 || clientIndex >= clients.length) {
        return res.status(404).json({ success: false, error: 'Client index out of bounds or not found' });
    }

    // Soft delete (archive) instead of hard delete
    const client = await Client.findById(clients[clientIndex]._id);
    if (client) {
      client.isActive = false;
      await client.save();
    }
  res.json({ success: true });
  } catch (error) {
    console.error('Delete client error:', error);
    res.status(500).json({ success: false, error: 'Failed to delete client' });
  }
});

// --- PURCHASES ---
app.get('/api/purchases', authorize(['superadmin', 'master-admin', 'admin', 'branch']), async (req, res) => {
  try {
    const purchases = await Purchase.find({ isActive: true }).populate('shopId', 'name shopId').sort({ dateTimeISO: -1 });
    const purchasesArray = purchases.map(p => {
      const shop = p.shopId;
      const purchaseObj = p.toObject();
      purchaseObj.id = purchaseObj._id.toString();
      purchaseObj.branchId = shop ? shop.shopId : null;
      delete purchaseObj._id;
      delete purchaseObj.__v;
      return purchaseObj;
    });
    res.json(purchasesArray);
  } catch (error) {
    console.error('Get purchases error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch purchases' });
  }
});

app.post('/api/purchases', 
  authorize(['superadmin', 'master-admin', 'admin', 'branch']),
  upload.fields([
      { name: 'invoiceFile', maxCount: 1 },
      { name: 'purchasedInvoiceFile', maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      const {
        shopName,
        branchId,
        clientName,
        phoneNumber,
        dateTime,
        dateTimeISO,
        invoiceNumber,
        comment,
        purchases,
        purchasedItem,
        variant,
        variant2,
        quantity,
        amount,
        money,
        units,
        weight,
        invoiceFileData,
        purchasedInvoiceFileData,
        invoiceFileName,
        purchasedInvoiceFileName
      } = req.body;

      // Find shop by branchId or shopName
      let shop = null;
      if (branchId) {
        shop = await Shop.findOne({ shopId: branchId.toLowerCase(), isActive: true });
      }
      if (!shop && shopName) {
        // Try to find by shop name (exact match or case-insensitive)
        shop = await Shop.findOne({ 
          $or: [
            { name: shopName },
            { shopId: shopName.toLowerCase() }
          ],
          isActive: true 
        });
      }
      
      if (!shop) {
        console.error('Shop not found. branchId:', branchId, 'shopName:', shopName);
        return res.status(404).json({ success: false, error: `Shop not found. branchId: ${branchId}, shopName: ${shopName}` });
      }

      const purchaseData = {
        shopId: shop._id,
        shopName: shop.name,
        clientName: clientName || '',
        phoneNumber: phoneNumber || '',
        dateTime: dateTime || '',
        dateTimeISO: dateTimeISO ? new Date(dateTimeISO) : new Date(),
        invoiceNumber: invoiceNumber || '',
        comment: comment || '',
        invoiceFileName: req.files && req.files.invoiceFile ? req.files.invoiceFile[0].filename : (invoiceFileName || null),
        purchasedInvoiceFileName: req.files && req.files.purchasedInvoiceFile ? req.files.purchasedInvoiceFile[0].filename : (purchasedInvoiceFileName || null),
        // Store base64 data if provided (for backward compatibility)
        invoiceFileData: invoiceFileData || null,
        purchasedInvoiceFileData: purchasedInvoiceFileData || null,
        createdBy: req.headers['x-username'] || null
      };

      // Handle multiple purchases or single purchase
      if (Array.isArray(purchases) && purchases.length > 0) {
        // Process purchases array - keep money as string if it contains currency
        purchaseData.purchases = purchases.map(p => ({
          ...p,
          money: p.money || 0, // Keep as is (can be string like "1,345RWF" or number)
          quantity: typeof p.quantity === 'string' ? parseFloat(p.quantity) || 0 : (p.quantity || 0),
          amount: typeof p.amount === 'string' ? parseFloat(p.amount) || 0 : (p.amount || 0)
        }));
      } else {
        purchaseData.purchasedItem = purchasedItem || '';
        purchaseData.variant = variant || '';
        purchaseData.variant2 = variant2 || '';
        purchaseData.quantity = typeof quantity === 'string' ? parseFloat(quantity) || 0 : (quantity || 0);
        purchaseData.amount = typeof amount === 'string' ? parseFloat(amount) || 0 : (amount || 0);
        purchaseData.money = money || 0; // Keep as is (can be string or number)
        purchaseData.units = units || '';
        purchaseData.weight = weight || '';
      }

      const purchase = await Purchase.create(purchaseData);
      const purchaseObj = purchase.toObject();
      purchaseObj.id = purchaseObj._id.toString();
      purchaseObj.branchId = shop.shopId;
      delete purchaseObj._id;
      delete purchaseObj.__v;

      res.json({ success: true, purchase: purchaseObj });
    } catch (error) {
      console.error('Create purchase error:', error);
      console.error('Error details:', error.message);
      console.error('Error stack:', error.stack);
      res.status(500).json({ success: false, error: 'Failed to create purchase', details: error.message });
    }
  }
);

app.delete('/api/purchases/:purchaseId', authorize(['superadmin', 'master-admin', 'admin']), async (req, res) => {
  try {
  const { purchaseId } = req.params;
    const purchase = await Purchase.findById(purchaseId);
    if (!purchase) {
    return res.status(404).json({ success: false, error: 'Purchase not found' });
  }

    // Soft delete (archive) instead of hard delete
    purchase.isActive = false;
    await purchase.save();
  res.json({ success: true, message: 'Purchase archived and deleted successfully' });
  } catch (error) {
    console.error('Delete purchase error:', error);
    res.status(500).json({ success: false, error: 'Failed to delete purchase' });
  }
});

// Archive endpoints (simplified - using isActive flag or direct deletion)
app.get('/api/archived-branches', authorize(['superadmin']), async (req, res) => {
  try {
    const shops = await Shop.find({ isActive: false });
    const shopsObj = {};
    shops.forEach(shop => {
      shopsObj[shop.shopId] = {
        name: shop.name,
        location: shop.location
      };
    });
    res.json(shopsObj);
  } catch (error) {
    console.error('Get archived shops error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch archived shops' });
  }
});

app.get('/api/archived-users', authorize(['superadmin']), async (req, res) => {
  try {
    const users = await User.find({ isActive: false }).populate('shopId', 'shopId');
    const usersObj = {};
    users.forEach(user => {
      const shop = user.shopId;
      usersObj[user.username] = {
        password: user.password,
        role: mapRoleBackward(user.role),
        branch: shop ? shop.shopId : null,
        createdAt: user.createdAt.toISOString(),
        createdBy: user.createdBy || null
      };
    });
    res.json(usersObj);
  } catch (error) {
    console.error('Get archived users error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch archived users' });
  }
});

app.get('/api/archived-clients', authorize(['superadmin']), async (req, res) => {
  try {
    const clients = await Client.find({ isActive: false }).populate('shopId', 'shopId');
    const clientsObj = {};
    clients.forEach(client => {
      const shopId = client.shopId ? client.shopId.shopId : 'unknown';
      if (!clientsObj[shopId]) {
        clientsObj[shopId] = [];
      }
      clientsObj[shopId].push({
        id: client._id.toString(),
        name: client.name,
        phoneNumber: client.phoneNumber
      });
    });
    res.json(clientsObj);
  } catch (error) {
    console.error('Get archived clients error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch archived clients' });
  }
});

app.get('/api/archived-purchases', authorize(['superadmin']), async (req, res) => {
  try {
    const purchases = await Purchase.find({ isActive: false }).populate('shopId', 'name shopId').sort({ dateTimeISO: -1 });
    const purchasesArray = purchases.map(p => {
      const shop = p.shopId;
      const purchaseObj = p.toObject();
      purchaseObj.id = purchaseObj._id.toString();
      purchaseObj.branchId = shop ? shop.shopId : null;
      delete purchaseObj._id;
      delete purchaseObj.__v;
      return purchaseObj;
    });
    res.json(purchasesArray);
  } catch (error) {
    console.error('Get archived purchases error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch archived purchases' });
  }
});

// --- RESTORE ENDPOINTS ---
app.post('/api/restore/branch/:branchId', authorize(['superadmin']), async (req, res) => {
  try {
    const { branchId } = req.params;
    const { withAll } = req.body; // true to restore clients and purchases too
    
    const shop = await Shop.findOne({ shopId: branchId.toLowerCase(), isActive: false });
    if (!shop) {
      return res.status(404).json({ success: false, error: 'Archived shop not found' });
    }

    // Restore shop
    shop.isActive = true;
    await shop.save();

    // Always restore users
    await User.updateMany(
      { shopId: shop._id },
      { isActive: true }
    );

    // Conditionally restore clients and purchases
    if (withAll === true) {
      await Client.updateMany(
        { shopId: shop._id },
        { isActive: true }
      );
      await Purchase.updateMany(
        { shopId: shop._id },
        { isActive: true }
      );
    }

    res.json({ 
      success: true, 
      message: withAll ? 'Shop, users, clients, and purchases restored successfully' : 'Shop and users restored successfully' 
    });
  } catch (error) {
    console.error('Restore shop error:', error);
    res.status(500).json({ success: false, error: 'Failed to restore shop', details: error.message });
  }
});

app.post('/api/restore/user/:username', authorize(['superadmin']), async (req, res) => {
  try {
  const { username } = req.params;
    const user = await User.findOne({ username: username.toLowerCase(), isActive: false });
    if (!user) {
    return res.status(404).json({ success: false, error: 'Archived user not found' });
  }
    user.isActive = true;
    await user.save();
  res.json({ success: true, message: 'User restored successfully' });
  } catch (error) {
    console.error('Restore user error:', error);
    res.status(500).json({ success: false, error: 'Failed to restore user' });
  }
});

app.post('/api/restore/client/:clientId', authorize(['superadmin']), async (req, res) => {
  try {
    const { clientId } = req.params;
    const client = await Client.findById(clientId);
    if (!client || client.isActive) {
    return res.status(404).json({ success: false, error: 'Archived client not found' });
  }
    
    // Check if shop is active
    const shop = await Shop.findById(client.shopId);
    if (!shop || !shop.isActive) {
      return res.status(400).json({ success: false, error: 'Cannot restore client: Shop must be restored first' });
    }

    client.isActive = true;
    await client.save();
  res.json({ success: true, message: 'Client restored successfully' });
  } catch (error) {
    console.error('Restore client error:', error);
    res.status(500).json({ success: false, error: 'Failed to restore client' });
  }
});

app.post('/api/restore/purchase/:purchaseId', authorize(['superadmin']), async (req, res) => {
  try {
  const { purchaseId } = req.params;
    const purchase = await Purchase.findById(purchaseId);
    if (!purchase || purchase.isActive) {
    return res.status(404).json({ success: false, error: 'Archived purchase not found' });
  }
    
    // Check if shop is active
    const shop = await Shop.findById(purchase.shopId);
    if (!shop || !shop.isActive) {
      return res.status(400).json({ success: false, error: 'Cannot restore purchase: Shop must be restored first' });
    }

    purchase.isActive = true;
    await purchase.save();
  res.json({ success: true, message: 'Purchase restored successfully' });
  } catch (error) {
    console.error('Restore purchase error:', error);
    res.status(500).json({ success: false, error: 'Failed to restore purchase' });
  }
});

// --- PERMANENT DELETE ENDPOINTS ---
app.delete('/api/archived-branches/:branchId', authorize(['superadmin']), async (req, res) => {
  try {
  const { branchId } = req.params;
    const shop = await Shop.findOne({ shopId: branchId.toLowerCase(), isActive: false });
    if (!shop) {
    return res.status(404).json({ success: false, error: 'Archived shop not found' });
    }
    
    // Permanently delete shop and all associated archived data
    await User.deleteMany({ shopId: shop._id, isActive: false });
    await Client.deleteMany({ shopId: shop._id, isActive: false });
    await Purchase.deleteMany({ shopId: shop._id, isActive: false });
    await Shop.findByIdAndDelete(shop._id);
    
    res.json({ success: true, message: 'Shop and all associated data permanently deleted' });
  } catch (error) {
    console.error('Permanently delete shop error:', error);
    res.status(500).json({ success: false, error: 'Failed to permanently delete shop' });
  }
});

app.delete('/api/archived-users/:username', authorize(['superadmin']), async (req, res) => {
  try {
  const { username } = req.params;
    const user = await User.findOne({ username: username.toLowerCase(), isActive: false });
    if (!user) {
    return res.status(404).json({ success: false, error: 'Archived user not found' });
    }
    await User.findByIdAndDelete(user._id);
    res.json({ success: true, message: 'User permanently deleted' });
  } catch (error) {
    console.error('Permanently delete user error:', error);
    res.status(500).json({ success: false, error: 'Failed to permanently delete user' });
  }
});

app.delete('/api/archived-clients/:clientId', authorize(['superadmin']), async (req, res) => {
  try {
    const { clientId } = req.params;
    const client = await Client.findById(clientId);
    if (!client || client.isActive) {
    return res.status(404).json({ success: false, error: 'Archived client not found' });
    }
    await Client.findByIdAndDelete(clientId);
    res.json({ success: true, message: 'Client permanently deleted' });
  } catch (error) {
    console.error('Permanently delete client error:', error);
    res.status(500).json({ success: false, error: 'Failed to permanently delete client' });
  }
});

app.delete('/api/archived-purchases/:purchaseId', authorize(['superadmin']), async (req, res) => {
  try {
  const { purchaseId } = req.params;
    const purchase = await Purchase.findById(purchaseId);
    if (!purchase || purchase.isActive) {
    return res.status(404).json({ success: false, error: 'Archived purchase not found' });
    }
    await Purchase.findByIdAndDelete(purchaseId);
    res.json({ success: true, message: 'Purchase permanently deleted' });
  } catch (error) {
    console.error('Permanently delete purchase error:', error);
    res.status(500).json({ success: false, error: 'Failed to permanently delete purchase' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
}); 
