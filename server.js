const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static('public'));

const DATA_FILE = path.join(__dirname, 'data.json');

let db = { 
    webhookUrl: 'https://discord.com/api/webhooks/1490980486724583564/XILIthQF8FhQgj4EYEvciFE5D9-CxBPQV5trKKRTBuzBs_pwLtM-o51CKYl6JaadcGCm', 
    upgrades: [] 
};

if (fs.existsSync(DATA_FILE)) {
    try {
        const loadedData = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        db.upgrades = loadedData.upgrades || [];
        if (loadedData.webhookUrl) {
            db.webhookUrl = loadedData.webhookUrl;
        }
    } catch (e) {
        console.error("Erreur de lecture du fichier de données.");
    }
}

function saveData() {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db));
}

app.get('/api/data', (req, res) => {
    res.json(db);
});

app.post('/api/webhook', (req, res) => {
    db.webhookUrl = req.body.url;
    saveData();
    res.sendStatus(200);
});

app.post('/api/upgrades', (req, res) => {
    db.upgrades.push(req.body);
    saveData();
    res.json(db.upgrades);
});

app.delete('/api/upgrades/:id', (req, res) => {
    db.upgrades = db.upgrades.filter(u => u.id !== parseInt(req.params.id));
    saveData();
    res.json(db.upgrades);
});

setInterval(async () => {
    const now = Date.now();
    let needsSave = false;

    for (let u of db.upgrades) {
        if (u.endTime <= now && !u.notified) {
            if (db.webhookUrl) {
                try {
                    await fetch(db.webhookUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            username: "CoC Upgrade Tracker",
                            content: `L'amélioration de **${u.name}** sur le compte **${u.account}** est terminée !`
                        })
                    });
                } catch (error) {
                    console.error("Erreur webhook Discord :", error);
                }
            }
            u.notified = true;
            needsSave = true;
        }
    }

    if (needsSave) {
        saveData();
    }
}, 60000);

app.listen(port, () => {
    console.log(`Serveur en cours d'exécution sur http://localhost:${port}`);
});