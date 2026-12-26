# Friends Record

A small full-stack app for keeping your friends' and classmates' details in one place: contact details, registration number, date of birth, CGPA, year and semester.

Built with Node.js, Express and MySQL, with a plain HTML, CSS and JavaScript front end (no build step).

## Features

- Add, edit and delete records from a single dashboard
- Search by name, registration number, email or phone (press `/` to jump to search)
- Filter by year and semester, sort by any column, 10 records per page
- Summary of total records, average CGPA and how many people are in each year
- Delete with a 6-second Undo
- Export the current list to CSV (opens cleanly in Excel or Google Sheets)
- Light and dark themes, and a card layout on phones
- Form checks in the browser and again on the server, with a clear message beside each field
- Safe by default: record text is never inserted as HTML, SQL uses placeholders, and database errors stay in the server log

## Tech stack

- **Front end:** HTML, CSS, JavaScript
- **Back end:** Node.js, Express
- **Database:** MySQL (via `mysql2`)

## Project structure

```
Friends-Record/
├── Public/                 Front end
│   ├── index.html          Dashboard
│   ├── style.css
│   ├── app.js
│   └── view.html           Old link, now redirects to index.html
├── Routes/
│   ├── studentRoutes.js    REST API for records
│   └── validate.js         Field checks shared by create and update
├── test/
│   └── validate.test.js
├── db.js                   MySQL connection pool
├── server.js               Express server
├── schema.sql              Database and table setup
├── .env.example            Copy to .env and fill in
└── package.json
```

## Setup

1. Clone the repository and install dependencies:

```
git clone https://github.com/Aarav2104/Friends-Record.git
cd Friends-Record
npm install
```

2. Create the database and table:

```
mysql -u root -p < schema.sql
```

3. Copy `.env.example` to `.env` and fill in your database details:

```
DB_HOST=localhost
DB_USER=app_user
DB_PASSWORD=your_password
DB_NAME=friendsrecord
PORT=3000
```

`.env` is in `.gitignore`, so it never gets committed.

4. Start the server and open http://localhost:3000:

```
npm start
```

5. Run the tests:

```
npm test
```

### Already have the old `students` table?

The app uses the same table and columns as before, so existing records keep working. To block duplicate registration numbers, add a unique key once:

```
ALTER TABLE students ADD UNIQUE (regNo);
```

## API

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/students` | List all records |
| GET | `/api/students/:id` | Get one record |
| POST | `/api/students` | Add a record |
| PUT | `/api/students/:id` | Update a record |
| DELETE | `/api/students/:id` | Delete a record |

Invalid input returns `400` with a message for each field, and a duplicate registration number returns `409`.

## Security practices

- Database credentials live in `.env`, never in the code
- A limited MySQL user with only SELECT, INSERT, UPDATE and DELETE (see `schema.sql`)
- Parameterised SQL queries
- Record text rendered with `textContent`, so names can't run scripts
- CSV export guards against spreadsheet formula injection

## Next ideas

- Sign-in so only you can see and change records
- Import records from CSV
- Deploy (for example Render with a hosted MySQL database) and add a live demo link here

## Author

**Aarav Garg**
BTech CSE | Frontend and Full Stack Developer
