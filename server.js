const mysql = require('mysql2'); // Import the mysql2 package

// Create a connection to the database
const connection = mysql.createConnection({
    host: 'localhost',      // Your MySQL host (usually localhost for XAMPP)
    user: 'root',           // Your MySQL username (default for XAMPP is 'root')
    password: '',           // Your MySQL password (default for XAMPP is empty)
    database: 'guje' // The name of your database in phpMyAdmin
});

// Connect to the MySQL server
connection.connect((err) => {
    if (err) {
        console.error('Error connecting to the database:', err.stack);
        return;
    }
    console.log('Connected to MySQL database as ID ' + connection.threadId);
});

// You can then perform queries, for example:
// connection.query('SELECT * FROM your_table_name', (error, results, fields) => {
//   if (error) throw error;
//   console.log(results);
// });

// Close the connection when done (or use a connection pool for a server that stays running)
// connection.end(); 
