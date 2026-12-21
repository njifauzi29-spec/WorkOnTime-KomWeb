const pool = require('../config/db');

const VALID_PRIORITIES = ['high', 'medium', 'low'];
const VALID_STATUSES = ['todo', 'in_progress', 'done'];

const validateTaskPayload = ({ title, priority, status, due_date, buffer_date }, requireTitle = true) => {
  if (requireTitle && (!title || String(title).trim() === '')) {
    return 'Judul tugas wajib diisi.';
  }
  if (title !== undefined && title !== null && String(title).trim() === '') {
    return 'Judul tugas wajib diisi.';
  }
  if (priority && !VALID_PRIORITIES.includes(priority)) {
    return 'Prioritas harus berupa high, medium, atau low.';
  }
  if (status && !VALID_STATUSES.includes(status)) {
    return 'Status harus berupa todo, in_progress, atau done.';
  }
  if (buffer_date && due_date && new Date(buffer_date) > new Date(due_date)) {
    return 'Tanggal buffer tidak boleh lebih lambat dari tenggat waktu asli.';
  }
  return null;
};

const getTasks = async (req, res, next) => {
  try {
    const { status, priority, category_id } = req.query;
    const conditions = [];
    const values = [];

    if (status) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: 'Filter status tidak valid.' });
      }
      values.push(status);
      conditions.push(`t.status = $${values.length}`);
    }

    if (priority) {
      if (!VALID_PRIORITIES.includes(priority)) {
        return res.status(400).json({ success: false, message: 'Filter prioritas tidak valid.' });
      }
      values.push(priority);
      conditions.push(`t.priority = $${values.length}`);
    }

    if (category_id) {
      const parsedCategoryId = Number(category_id);
      if (!Number.isInteger(parsedCategoryId) || parsedCategoryId <= 0) {
        return res.status(400).json({ success: false, message: 'Filter category_id tidak valid.' });
      }
      values.push(parsedCategoryId);
      conditions.push(`t.category_id = $${values.length}`);
    }

    let sql = `
      SELECT
        t.id,
        t.title,
        t.description,
        t.priority,
        t.status,
        TO_CHAR(t.due_date, 'YYYY-MM-DD') AS due_date,
        TO_CHAR(t.buffer_date, 'YYYY-MM-DD') AS buffer_date,
        t.category_id,
        c.name AS category_name,
        t.created_at,
        t.updated_at
      FROM tasks t
      LEFT JOIN categories c ON t.category_id = c.id
    `;

    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }

    sql += ' ORDER BY t.id DESC';

    const result = await pool.query(sql, values);
    res.status(200).json({
      success: true,
      data: result.rows
    });
  } catch (err) {
    next(err);
  }
};

const getTaskById = async (req, res, next) => {
  try {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({ success: false, message: 'ID tugas tidak valid.' });
    }

    const result = await pool.query(
      `
        SELECT
          t.id,
          t.title,
          t.description,
          t.priority,
          t.status,
          TO_CHAR(t.due_date, 'YYYY-MM-DD') AS due_date,
          TO_CHAR(t.buffer_date, 'YYYY-MM-DD') AS buffer_date,
          t.category_id,
          c.name AS category_name,
          t.created_at,
          t.updated_at
        FROM tasks t
        LEFT JOIN categories c ON t.category_id = c.id
        WHERE t.id = $1
      `,
      [taskId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Tugas tidak ditemukan.' });
    }

    res.status(200).json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
};

const createTask = async (req, res, next) => {
  try {
    const { title, description, priority, status, due_date, buffer_date, category_id } = req.body;
    const errorMessage = validateTaskPayload({ title, priority, status, due_date, buffer_date }, true);
    if (errorMessage) {
      return res.status(400).json({ success: false, message: errorMessage });
    }

    const parsedCategoryId = category_id ? Number(category_id) : null;
    if (category_id && (!Number.isInteger(parsedCategoryId) || parsedCategoryId <= 0)) {
      return res.status(400).json({ success: false, message: 'Kategori tidak valid.' });
    }

    const query = `
      INSERT INTO tasks (title, description, priority, status, due_date, buffer_date, category_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING
        id,
        title,
        description,
        priority,
        status,
        TO_CHAR(due_date, 'YYYY-MM-DD') AS due_date,
        TO_CHAR(buffer_date, 'YYYY-MM-DD') AS buffer_date,
        category_id,
        created_at,
        updated_at
    `;

    const values = [
      String(title).trim(),
      description ? String(description).trim() : null,
      priority || 'medium',
      status || 'todo',
      due_date || null,
      buffer_date || null,
      parsedCategoryId
    ];

    const result = await pool.query(query, values);
    res.status(201).json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({ success: false, message: 'ID tugas tidak valid.' });
    }

    const { title, description, priority, status, due_date, buffer_date, category_id } = req.body;
    const errorMessage = validateTaskPayload({ title, priority, status, due_date, buffer_date }, true);
    if (errorMessage) {
      return res.status(400).json({ success: false, message: errorMessage });
    }

    const parsedCategoryId = category_id ? Number(category_id) : null;
    if (category_id && (!Number.isInteger(parsedCategoryId) || parsedCategoryId <= 0)) {
      return res.status(400).json({ success: false, message: 'Kategori tidak valid.' });
    }

    const query = `
      UPDATE tasks
      SET
        title = $1,
        description = $2,
        priority = $3,
        status = $4,
        due_date = $5,
        buffer_date = $6,
        category_id = $7,
        updated_at = NOW()
      WHERE id = $8
      RETURNING
        id,
        title,
        description,
        priority,
        status,
        TO_CHAR(due_date, 'YYYY-MM-DD') AS due_date,
        TO_CHAR(buffer_date, 'YYYY-MM-DD') AS buffer_date,
        category_id,
        created_at,
        updated_at
    `;

    const values = [
      String(title).trim(),
      description ? String(description).trim() : null,
      priority || 'medium',
      status || 'todo',
      due_date || null,
      buffer_date || null,
      parsedCategoryId,
      taskId
    ];

    const result = await pool.query(query, values);
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Tugas tidak ditemukan.' });
    }

    res.status(200).json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
};

const updateTaskStatus = async (req, res, next) => {
  try {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({ success: false, message: 'ID tugas tidak valid.' });
    }

    const { status } = req.body;
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Status tidak valid.' });
    }

    const result = await pool.query(
      `
        UPDATE tasks
        SET status = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING
          id,
          title,
          description,
          priority,
          status,
          TO_CHAR(due_date, 'YYYY-MM-DD') AS due_date,
          TO_CHAR(buffer_date, 'YYYY-MM-DD') AS buffer_date,
          category_id,
          created_at,
          updated_at
      `,
      [status, taskId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Tugas tidak ditemukan.' });
    }

    res.status(200).json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({ success: false, message: 'ID tugas tidak valid.' });
    }

    const result = await pool.query(
      'DELETE FROM tasks WHERE id = $1 RETURNING id',
      [taskId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Tugas tidak ditemukan.' });
    }

    res.status(200).json({
      success: true,
      message: 'Tugas berhasil dihapus.'
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask
};
