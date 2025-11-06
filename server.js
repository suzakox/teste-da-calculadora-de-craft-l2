require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const {
  DB_HOST='127.0.0.1',
  DB_PORT=3306,
  DB_USER='root',
  DB_PASS='password',
  DB_NAME='l2jdb'
} = process.env;

let pool;
async function getPool(){
  if(pool) return pool;
  pool = mysql.createPool({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASS,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });
  return pool;
}

app.get('/api/recipes', async (req,res) => {
  try{
    const p = await getPool();
    const [recipes] = await p.query('SELECT recipe_id AS id, recipe_name AS name, success_rate, item_id AS result_item_id, item_count AS result_qty FROM recipes');
    const [ings] = await p.query('SELECT recipe_id, item_id, quantity FROM recipe_ingredients');
    const map = {};
    for(const r of recipes){
      map[r.id] = {
        id: r.id,
        name: r.name,
        successRate: r.success_rate,
        result: { itemId: r.result_item_id, qty: r.result_qty },
        ingredients: []
      };
    }
    for(const i of ings){
      if(map[i.recipe_id]){
        map[i.recipe_id].ingredients.push({ itemId: i.item_id, qty: i.quantity });
      }
    }
    res.json(Object.values(map));
  }catch(e){
    console.error(e);
    res.status(500).json({error: e.message});
  }
});

const port = process.env.PORT || 3001;
app.listen(port, ()=> console.log('Backend listening on port', port));
