const mongoose = require('mongoose');

const purchaseSchema = new mongoose.Schema({
  shopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shop',
    required: true
  },
  shopName: {
    type: String,
    required: true
  },
  clientName: {
    type: String,
    default: ''
  },
  phoneNumber: {
    type: String,
    default: ''
  },
  dateTime: {
    type: String,
    default: ''
  },
  dateTimeISO: {
    type: Date,
    default: Date.now
  },
  invoiceNumber: {
    type: String,
    default: ''
  },
  comment: {
    type: String,
    default: ''
  },
  invoiceFileName: {
    type: String,
    default: null
  },
  purchasedInvoiceFileName: {
    type: String,
    default: null
  },
  invoiceFileData: {
    type: String,
    default: null
  },
  purchasedInvoiceFileData: {
    type: String,
    default: null
  },
  // Support both single purchase and multiple purchases
  purchasedItem: {
    type: String,
    default: ''
  },
  variant: {
    type: String,
    default: ''
  },
  variant2: {
    type: String,
    default: ''
  },
  quantity: {
    type: Number,
    default: 0
  },
  amount: {
    type: Number,
    default: 0
  },
  money: {
    type: mongoose.Schema.Types.Mixed, // Accept both Number and String (e.g., "1,345RWF")
    default: 0
  },
  units: {
    type: String,
    default: ''
  },
  weight: {
    type: String,
    default: ''
  },
  // Array for multiple purchases
  purchases: [{
    purchasedItem: String,
    variant: String,
    variant2: String,
    quantity: {
      type: mongoose.Schema.Types.Mixed, // Accept both Number and String
      default: 0
    },
    amount: {
      type: mongoose.Schema.Types.Mixed, // Accept both Number and String
      default: 0
    },
    money: {
      type: mongoose.Schema.Types.Mixed, // Accept both Number and String (e.g., "1,345RWF")
      default: 0
    },
    units: String,
    weight: String
  }],
  createdBy: {
    type: String,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for faster queries
purchaseSchema.index({ shopId: 1, createdAt: -1 });
purchaseSchema.index({ dateTimeISO: -1 });

module.exports = mongoose.model('Purchase', purchaseSchema);

