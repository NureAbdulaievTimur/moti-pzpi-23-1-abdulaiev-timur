const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
    user: 'postgres', // Замість 'postgres' вкажіть ваш логін до БД
    host: 'localhost',
    database: 'MOTI', // Замість 'MOTI' вкажіть назву вашої БД
    password: 'testpassword', // Замість 'Thisisapassword321/' вкажіть ваш пароль до БД
    port: 5432,
});

const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(err => {
        console.error("Помилка БД:", err.message);
        res.status(500).json({ error: err.message });
    });
};

app.get('/api/alternatives', asyncHandler(async (req, res) => {
    const result = await pool.query('SELECT * FROM public."Alternative" ORDER BY "Alternative_id" ASC');
    res.json(result.rows);
}));
app.post('/api/alternatives', asyncHandler(async (req, res) => {
    await pool.query('INSERT INTO public."Alternative" ("Alternative_name") VALUES ($1)', [req.body.name]);
    res.json({ success: true });
}));
app.put('/api/alternatives/:id', asyncHandler(async (req, res) => {
    await pool.query('UPDATE public."Alternative" SET "Alternative_name" = $1 WHERE "Alternative_id" = $2', [req.body.name, req.params.id]);
    res.json({ success: true });
}));
app.delete('/api/alternatives/:id', asyncHandler(async (req, res) => {
    const id = req.params.id;
    await pool.query('DELETE FROM public."Vector" WHERE "Alternative_id" = $1', [id]);
    await pool.query('DELETE FROM public."Result" WHERE "Alternative_id" = $1', [id]);
    await pool.query('DELETE FROM public."Alternative" WHERE "Alternative_id" = $1', [id]);
    res.json({ success: true });
}));

app.get('/api/criteria', asyncHandler(async (req, res) => {
    const result = await pool.query('SELECT * FROM public."Criterion" ORDER BY "Criterion_id" ASC');
    res.json(result.rows);
}));
app.post('/api/criteria', asyncHandler(async (req, res) => {
    await pool.query('INSERT INTO public."Criterion" ("Criterion_name") VALUES ($1)', [req.body.name]);
    res.json({ success: true });
}));
app.put('/api/criteria/:id', asyncHandler(async (req, res) => {
    await pool.query('UPDATE public."Criterion" SET "Criterion_name" = $1 WHERE "Criterion_id" = $2', [req.body.name, req.params.id]);
    res.json({ success: true });
}));
app.delete('/api/criteria/:id', asyncHandler(async (req, res) => {
    const id = req.params.id;
    await pool.query('DELETE FROM public."Vector" WHERE "Criterion_id" = $1', [id]);
    await pool.query('DELETE FROM public."Criterion" WHERE "Criterion_id" = $1', [id]);
    res.json({ success: true });
}));

app.get('/api/lpr', asyncHandler(async (req, res) => {
    const result = await pool.query('SELECT * FROM public."LPR" ORDER BY "LPR_id" ASC');
    res.json(result.rows);
}));
app.post('/api/lpr', asyncHandler(async (req, res) => {
    const { name, description, range } = req.body;
    await pool.query('INSERT INTO public."LPR" ("LPR_name", "LPR_description", "LPR_range") VALUES ($1, $2, $3)', [name, description, range || 0]);
    res.json({ success: true });
}));
app.put('/api/lpr/:id', asyncHandler(async (req, res) => {
    const { name, description, range } = req.body;
    await pool.query('UPDATE public."LPR" SET "LPR_name"=$1, "LPR_description"=$2, "LPR_range"=$3 WHERE "LPR_id"=$4', [name, description, range || 0, req.params.id]);
    res.json({ success: true });
}));
app.delete('/api/lpr/:id', asyncHandler(async (req, res) => {
    const id = req.params.id;
    await pool.query('DELETE FROM public."Result" WHERE "LPR_id" = $1', [id]);
    await pool.query('DELETE FROM public."LPR" WHERE "LPR_id" = $1', [id]);
    res.json({ success: true });
}));

app.get('/api/vectors', asyncHandler(async (req, res) => {
    const query = `
        SELECT v."Vector_id", v."Alternative_id", v."Criterion_id", a."Alternative_name", c."Criterion_name", v."Mark"
        FROM public."Vector" v
        JOIN public."Alternative" a ON v."Alternative_id" = a."Alternative_id"
        JOIN public."Criterion" c ON v."Criterion_id" = c."Criterion_id"
    `;
    const result = await pool.query(query);
    res.json(result.rows);
}));
app.post('/api/vectors', asyncHandler(async (req, res) => {
    const { alt_id, crit_id, mark } = req.body;
    await pool.query('INSERT INTO public."Vector" ("Alternative_id", "Criterion_id", "Mark") VALUES ($1, $2, $3)', [alt_id, crit_id, mark]);
    res.json({ success: true });
}));
app.put('/api/vectors/:id', asyncHandler(async (req, res) => {
    const { alt_id, crit_id, mark } = req.body;
    await pool.query('UPDATE public."Vector" SET "Alternative_id"=$1, "Criterion_id"=$2, "Mark"=$3 WHERE "Vector_id"=$4', [alt_id, crit_id, mark, req.params.id]);
    res.json({ success: true });
}));
app.delete('/api/vectors/:id', asyncHandler(async (req, res) => {
    await pool.query('DELETE FROM public."Vector" WHERE "Vector_id" = $1', [req.params.id]);
    res.json({ success: true });
}));

async function fixDatabaseIds() {
    try {
        await pool.query('ALTER TABLE public."Alternative" ALTER COLUMN "Alternative_id" RESTART WITH 100');
        await pool.query('ALTER TABLE public."Criterion" ALTER COLUMN "Criterion_id" RESTART WITH 100');
        await pool.query('ALTER TABLE public."LPR" ALTER COLUMN "LPR_id" RESTART WITH 100');
        await pool.query('ALTER TABLE public."Vector" ALTER COLUMN "Vector_id" RESTART WITH 100');
    } catch (err) {
        console.error("Помилка синхронізації БД:", err.message);
    }
}
fixDatabaseIds();

app.get('/api/results', asyncHandler(async (req, res) => {
    const query = `
        SELECT r."Result_id", r."Alternative_range", a."Alternative_name", l."LPR_name"
        FROM public."Result" r
        JOIN public."Alternative" a ON r."Alternative_id" = a."Alternative_id"
        JOIN public."LPR" l ON r."LPR_id" = l."LPR_id"
        ORDER BY l."LPR_name", r."Alternative_range" ASC
    `;
    const result = await pool.query(query);
    res.json(result.rows);
}));

app.post('/api/results', asyncHandler(async (req, res) => {
    const { lpr_id, rankings } = req.body; 

    await pool.query('DELETE FROM public."Result" WHERE "LPR_id" = $1', [lpr_id]);

    for(let item of rankings) {
        await pool.query(
            'INSERT INTO public."Result" ("LPR_id", "Alternative_id", "Alternative_range") VALUES ($1, $2, $3)',
            [lpr_id, item.alt_id, item.range]
        );
    }
    res.json({ success: true });
}));

app.listen(3000, () => console.log(`Сервер запущено на http://localhost:3000`));