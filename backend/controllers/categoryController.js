const pool = require('../config/db');

const getCategories = async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, name FROM categories ORDER BY id ASC'
    );
    res.status(200).json({
      success: true,
      data: result.rows
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getCategories
};
