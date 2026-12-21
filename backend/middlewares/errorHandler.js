const errorHandler = (err, req, res, next) => {
  console.error(err);

  if (err.code === '22P02' || err.code === '23514' || err.code === '23503') {
    return res.status(400).json({
      success: false,
      message: 'Data input tidak valid atau melanggar aturan basis data.'
    });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Terjadi kesalahan pada server.'
  });
};

module.exports = errorHandler;
