const express = require('express');
const bodyParser = require('body-parser');
const { Sequelize, DataTypes } = require('sequelize');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(bodyParser.json());

// ---------------- Database Configuration ----------------
// Default to mysql to match your Python logic
const DB_TYPE = process.env.DB_TYPE || 'mysql';
let sequelize;

if (DB_TYPE === 'mysql') {
    console.log("Connecting to MySQL (Aiven)...");
    
    // SSL Configuration for Aiven
    // CRITICAL: Ensure 'ca.pem' is uploaded to the same folder as this script
    let sslOptions = {};
    try {
        sslOptions = {
            ca: fs.readFileSync(path.join(__dirname, 'ca.pem'))
        };
    } catch (err) {
        console.warn("Warning: ca.pem not found. SSL connection might fail.");
    }

    sequelize = new Sequelize(
        process.env.DB_NAME,
        process.env.DB_USER,
        process.env.DB_PASSWORD,
        {
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            dialect: 'mysql',
            dialectOptions: {
                ssl: sslOptions
            },
            logging: false
        }
    );
} else {
    // SQLite Fallback (for local testing without Aiven)
    console.log("Using SQLite fallback...");
    sequelize = new Sequelize({
        dialect: 'sqlite',
        storage: path.join(__dirname, 'vendordb.sqlite'),
        logging: false
    });
}

// ---------------- Database Model ----------------
// Replaces class VendorDetails(db.Model)
const BusinessPartner = sequelize.define('BusinessPartner', {
    // --- CHANGE 1: Aadhar is Primary Key ---
    Aadhar_No: {
        type: DataTypes.STRING(12),
        primaryKey: true
    },
    // --- CHANGE 2: PAN is Unique ---
    PAN: {
        type: DataTypes.STRING(20),
        allowNull: false,
        unique: true
    },
    // Standardized Field Names
    Legal_Name: DataTypes.STRING(100),
    Business_Type: DataTypes.STRING(50),
    Registered_Address: DataTypes.STRING(200),
    Communication_Address: DataTypes.STRING(200),
    Email: DataTypes.STRING(100),
    Phone_Number: DataTypes.STRING(20),
    GSTIN: DataTypes.STRING(20),
    CIN: DataTypes.STRING(20),
    Udyam_ID: DataTypes.STRING(50),
    IEC_Code: DataTypes.STRING(50),
    TAN: DataTypes.STRING(20),
    Bank_Name: DataTypes.STRING(50),
    Branch: DataTypes.STRING(50),
    IFSC_Code: DataTypes.STRING(20),
    Account_Verification: DataTypes.STRING(50),
    GSTIN_Status: DataTypes.STRING(50),
    PAN_Status: DataTypes.STRING(50),
    Name_Match: DataTypes.STRING(50),
    PAN_Card: DataTypes.STRING(100),
    GST_Certificate: DataTypes.STRING(100),
    MSME_Certificate: DataTypes.STRING(100),
    Incorporation_Deed: DataTypes.STRING(100),
    Signature: DataTypes.STRING(100),
    Bank_Proof: DataTypes.STRING(100),
    Cancelled_Cheque: DataTypes.STRING(100),
    Address_Proof: DataTypes.STRING(100),
    City: DataTypes.STRING(50),
    State: DataTypes.STRING(50),
    Country: DataTypes.STRING(50),
    Pincode: DataTypes.STRING(10),
    Photo: DataTypes.STRING(100),
    Vendor_Name: DataTypes.STRING(100), 
    Contact_Person_Designation: DataTypes.STRING(50)
}, {
    tableName: 'business_partners', 
    timestamps: false
});

// Sync Database
sequelize.sync().then(() => {
    console.log("Database & Tables synchronized");
});

// ---------------- Routes ----------------

// Reset DB (Deletes all data!)
app.post('/reset-db', async (req, res) => {
    try {
        await sequelize.sync({ force: true });
        res.status(200).json({ message: "Database reset successfully. New Schema applied." });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Get All Business Partners
app.get('/business-partners', async (req, res) => {
    try {
        const bps = await BusinessPartner.findAll();
        res.status(200).json(bps);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Get by Aadhar
app.get('/business-partners/:aadhar', async (req, res) => {
    try {
        const bp = await BusinessPartner.findByPk(req.params.aadhar);
        if (bp) res.status(200).json(bp);
        else res.status(404).json({ message: "Business Partner not found" });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Create Business Partner
app.post('/business-partners', async (req, res) => {
    const data = req.body;
    const requiredFields = ['Legal_Name', 'Business_Type', 'Registered_Address', 
                            'Communication_Address', 'Email', 'Phone_Number', 'PAN', 'Aadhar_No'];
    
    const missing = requiredFields.filter(field => !data[field]);
    if (missing.length > 0) return res.status(400).json({ error: "Missing required fields", missing });

    try {
        const bp = await BusinessPartner.create(data);
        res.status(201).json({ message: "Business Partner added successfully", data: bp });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Update by Aadhar
app.put('/business-partners/:aadhar', async (req, res) => {
    try {
        const bp = await BusinessPartner.findByPk(req.params.aadhar);
        if (!bp) return res.status(404).json({ message: "Business Partner not found" });
        
        await bp.update(req.body);
        res.status(200).json({ message: "Business Partner updated successfully" });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Delete by Aadhar
app.delete('/business-partners/:aadhar', async (req, res) => {
    try {
        const bp = await BusinessPartner.findByPk(req.params.aadhar);
        if (!bp) return res.status(404).json({ message: "Business Partner not found" });

        await bp.destroy();
        res.status(200).json({ message: "Business Partner deleted successfully" });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});