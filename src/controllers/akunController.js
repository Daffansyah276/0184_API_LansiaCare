const bcrypt = require('bcrypt');
const pool = require('../config/db');

const SALT_ROUNDS = 10;
const VALID_ROLES = ['Petugas', 'Keluarga'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateUsernameOrEmail(value) {
    const trimmed = value.trim();
    if (trimmed.includes('@')) {
        return EMAIL_REGEX.test(trimmed);
    }
    return trimmed.length >= 3 && !/\s/.test(trimmed);
}

async function getAllAkun(req, res, next) {
    try {
        const search = (req.query.search || req.query.q || '').trim();
        let result;

        if (search) {
            const pattern = `%${search}%`;
            result = await pool.query(
                `SELECT id_akun, nama_lengkap, username, role, created_at
                 FROM akun
                 WHERE nama_lengkap ILIKE $1 OR username ILIKE $1 OR role ILIKE $1
                 ORDER BY id_akun DESC`,
                [pattern]
            );
        } else {
            result = await pool.query(
                `SELECT id_akun, nama_lengkap, username, role, created_at
                 FROM akun
                 ORDER BY id_akun DESC`
            );
        }

        return res.status(200).json({
            status: 'success',
            data: result.rows
        });
    } catch (err) {
        next(err);
    }
}

async function getAkunById(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID akun tidak valid.'
            });
        }

        const result = await pool.query(
            'SELECT id_akun, nama_lengkap, username, role, created_at FROM akun WHERE id_akun = $1',
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Data akun tidak ditemukan.'
            });
        }

        return res.status(200).json({
            status: 'success',
            data: result.rows[0]
        });
    } catch (err) {
        next(err);
    }
}

async function createAkun(req, res, next) {
    try {
        const { nama_lengkap, username, password, role } = req.body || {};

        if (!nama_lengkap || !username || !password || !role) {
            return res.status(400).json({
                status: 'error',
                message: 'Semua kolom wajib (nama_lengkap, username, password, role) harus diisi.'
            });
        }

        const cleanNama = String(nama_lengkap).trim();
        const cleanUsername = String(username).trim();
        const cleanRole = String(role).trim();

        if (!cleanNama) {
            return res.status(400).json({
                status: 'error',
                message: 'Nama lengkap tidak boleh kosong.'
            });
        }

        if (!validateUsernameOrEmail(cleanUsername)) {
            return res.status(400).json({
                status: 'error',
                message: 'Format username atau email tidak valid.'
            });
        }

        if (String(password).length < 6) {
            return res.status(400).json({
                status: 'error',
                message: 'Kata sandi minimal terdiri dari 6 karakter.'
            });
        }

        if (!VALID_ROLES.includes(cleanRole)) {
            return res.status(400).json({
                status: 'error',
                message: "Peran harus bernilai 'Petugas' atau 'Keluarga'."
            });
        }

        const existing = await pool.query(
            'SELECT id_akun FROM akun WHERE LOWER(username) = LOWER($1)',
            [cleanUsername]
        );
        if (existing.rowCount > 0) {
            return res.status(400).json({
                status: 'error',
                message: 'Username atau email sudah terdaftar.'
            });
        }

        const passwordHash = await bcrypt.hash(String(password), SALT_ROUNDS);
        const result = await pool.query(
            `INSERT INTO akun (nama_lengkap, username, password_hash, role)
             VALUES ($1, $2, $3, $4)
             RETURNING id_akun, nama_lengkap, username, role, created_at`,
            [cleanNama, cleanUsername, passwordHash, cleanRole]
        );

        return res.status(201).json({
            status: 'success',
            message: 'Data akun berhasil ditambahkan.',
            data: result.rows[0]
        });
    } catch (err) {
        next(err);
    }
}

async function updateAkun(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID akun tidak valid.'
            });
        }

        const existing = await pool.query('SELECT * FROM akun WHERE id_akun = $1', [id]);
        if (existing.rowCount === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Data akun tidak ditemukan.'
            });
        }

        const current = existing.rows[0];
        const {
            nama_lengkap = current.nama_lengkap,
            username = current.username,
            role = current.role,
            password
        } = req.body || {};

        const cleanNama = String(nama_lengkap).trim();
        const cleanUsername = String(username).trim();
        const cleanRole = String(role).trim();

        if (!cleanNama) {
            return res.status(400).json({
                status: 'error',
                message: 'Nama lengkap tidak boleh kosong.'
            });
        }

        if (!validateUsernameOrEmail(cleanUsername)) {
            return res.status(400).json({
                status: 'error',
                message: 'Format username atau email tidak valid.'
            });
        }

        if (!VALID_ROLES.includes(cleanRole)) {
            return res.status(400).json({
                status: 'error',
                message: "Peran harus bernilai 'Petugas' atau 'Keluarga'."
            });
        }

        const duplicate = await pool.query(
            'SELECT id_akun FROM akun WHERE LOWER(username) = LOWER($1) AND id_akun <> $2',
            [cleanUsername, id]
        );
        if (duplicate.rowCount > 0) {
            return res.status(400).json({
                status: 'error',
                message: 'Username atau email sudah digunakan oleh akun lain.'
            });
        }

        let result;
        if (password && String(password).trim() !== '') {
            if (String(password).length < 6) {
                return res.status(400).json({
                    status: 'error',
                    message: 'Kata sandi baru minimal terdiri dari 6 karakter.'
                });
            }
            const passwordHash = await bcrypt.hash(String(password), SALT_ROUNDS);
            result = await pool.query(
                `UPDATE akun
                 SET nama_lengkap = $1, username = $2, role = $3, password_hash = $4
                 WHERE id_akun = $5
                 RETURNING id_akun, nama_lengkap, username, role, created_at`,
                [cleanNama, cleanUsername, cleanRole, passwordHash, id]
            );
        } else {
            result = await pool.query(
                `UPDATE akun
                 SET nama_lengkap = $1, username = $2, role = $3
                 WHERE id_akun = $4
                 RETURNING id_akun, nama_lengkap, username, role, created_at`,
                [cleanNama, cleanUsername, cleanRole, id]
            );
        }

        return res.status(200).json({
            status: 'success',
            message: 'Data akun berhasil diperbarui.',
            data: result.rows[0]
        });
    } catch (err) {
        next(err);
    }
}

async function deleteAkun(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'ID akun tidak valid.'
            });
        }

        const result = await pool.query(
            'DELETE FROM akun WHERE id_akun = $1 RETURNING id_akun, nama_lengkap, username, role',
            [id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Data akun tidak ditemukan.'
            });
        }

        return res.status(200).json({
            status: 'success',
            message: 'Data akun berhasil dihapus.',
            data: result.rows[0]
        });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    getAllAkun,
    getAkunById,
    createAkun,
    updateAkun,
    deleteAkun
};
