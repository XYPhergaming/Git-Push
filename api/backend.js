'use strict';

module.exports = (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'application/json');
    res.status(200).json({ 
        apiUrl: process.env.BACKEND_API || '/api' 
    });
};