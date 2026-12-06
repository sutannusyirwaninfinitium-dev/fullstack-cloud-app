const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

let notes = [
  { id: 1, title: "Belajar Docker", done: true },
  { id: 2, title: "Setup CI/CD GitHub Actions", done: false },
  { id: 3, title: "Deploy ke AWS + Grafana", done: false }
];

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString()
  });
});

app.get("/api/notes", (req, res) => {
  res.status(200).json({
    data: notes
  });
});

app.post("/api/notes", (req, res) => {
  const { title } = req.body;
  if (!title || typeof title !== "string" || !title.trim()) {
    return res.status(400).json({
      error: "Field 'title' wajib diisi"
    });
  }

  const newNote = {
    id: notes.length + 1,
    title: title.trim(),
    done: false
  };
  notes.push(newNote);

  res.status(201).json({
    data: newNote
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Backend berjalan di port ${PORT}`);
  });
}

module.exports = app;
