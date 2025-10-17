const fs = require("fs");
const path = require("path");

const directoryPath = path.join(__dirname, "src"); // Ganti ke folder src kamu kalau beda

function walkDir(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(function (file) {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walkDir(file));
    } else if (file.endsWith(".js") || file.endsWith(".jsx")) {
      results.push(file);
    }
  });
  return results;
}

function replaceInFile(filePath) {
  let content = fs.readFileSync(filePath, "utf8");

  // Regex cari semua string yang ada "http://localhost:5000" atau 'http://localhost:5000' atau `http://localhost:5000`
  // dan ubah jadi backtick + ${process.env.REACT_APP_API_URL}
  // lalu sisanya tetap
  const regex = /(["'`])http:\/\/localhost:5000(\/[^\s"'`)]*)?/g;

  const replaced = content.replace(regex, (match, quote, pathPart = "") => {
    return `\`${"${process.env.REACT_APP_API_URL}"}${pathPart}\``;
  });

  if (content !== replaced) {
    fs.writeFileSync(filePath, replaced, "utf8");
    console.log(`Updated: ${filePath}`);
  }
}

const files = walkDir(directoryPath);
files.forEach(replaceInFile);
