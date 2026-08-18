const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const PORT = 3000;
const DATA_FILE = path.join(__dirname, "students.json");

function readStudents() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    return [];
  }
}

function writeStudents(students) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(students, null, 2));
}

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "GET" && url.pathname === "/api/students") {
    return sendJson(res, 200, readStudents());
  }

  if (req.method === "POST" && url.pathname === "/api/students") {
    let body = "";
    req.on("data", chunk => body += chunk);
    req.on("end", () => {
      try {
        const data = JSON.parse(body);
        if (!data.name || !data.department || !data.email) {
          return sendJson(res, 400, { error: "Name, department and email are required." });
        }
        const students = readStudents();
        const student = {
          id: Date.now(),
          name: data.name,
          department: data.department,
          email: data.email
        };
        students.push(student);
        writeStudents(students);
        sendJson(res, 201, student);
      } catch {
        sendJson(res, 400, { error: "Invalid JSON data." });
      }
    });
    return;
  }

  if (req.method === "DELETE" && url.pathname.startsWith("/api/students/")) {
    const id = Number(url.pathname.split("/").pop());
    const students = readStudents();
    const updated = students.filter(s => s.id !== id);
    if (updated.length === students.length) return sendJson(res, 404, { error: "Student not found." });
    writeStudents(updated);
    return sendJson(res, 200, { message: "Student deleted successfully." });
  }

  if (req.method === "GET" && url.pathname === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(`<!doctype html><html><head><title>Node Student Records</title>
    <style>body{font-family:Arial;max-width:850px;margin:40px auto;padding:0 15px;background:#f4f7fb}
    .box{background:white;padding:22px;border-radius:12px;margin-bottom:18px;box-shadow:0 4px 15px #ddd}
    input,button{padding:10px;margin:5px;border-radius:7px;border:1px solid #ccc}button{background:#2563eb;color:white;border:0;cursor:pointer}
    li{margin:10px 0;padding:10px;background:#f8fafc;list-style:none}.del{background:#dc2626}</style></head>
    <body><h1>Node.js Student Record System</h1><div class="box"><input id="name" placeholder="Name">
    <input id="department" placeholder="Department"><input id="email" placeholder="Email">
    <button onclick="add()">Add Student</button></div><div class="box"><h2>Students</h2><ul id="list"></ul></div>
    <script>
    async function load(){const r=await fetch('/api/students');const data=await r.json();list.innerHTML=data.map(s=>'<li><b>'+s.name+'</b> — '+s.department+' — '+s.email+' <button class="del" onclick="del('+s.id+')">Delete</button></li>').join('')||'<li>No students found.</li>'}
    async function add(){const data={name:name.value.trim(),department:department.value.trim(),email:email.value.trim()};if(!data.name||!data.department||!data.email)return alert('Fill all fields');await fetch('/api/students',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});name.value=department.value=email.value='';load()}
    async function del(id){await fetch('/api/students/'+id,{method:'DELETE'});load()} load();
    </script></body></html>`);
  }

  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("404 Not Found");
});

server.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
