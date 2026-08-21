const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

const STEAM_OPENID = "https://steamcommunity.com/openid/login";

app.use(express.static("public"));

app.get("/login", (req, res) => {
    const returnTo = `${BASE_URL}/auth/steam`;

    const params = new URLSearchParams({
        "openid.ns": "http://specs.openid.net/auth/2.0",
        "openid.mode": "checkid_setup",
        "openid.return_to": returnTo,
        "openid.realm": BASE_URL,
        "openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
        "openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select"
    });

    res.redirect(`${STEAM_OPENID}?${params.toString()}`);
});

app.get("/auth/steam", async (req, res) => {
    try {
        if (req.query["openid.mode"] !== "id_res") {
            return res.status(400).send("Login Steam cancelado.");
        }

        const claimedId = req.query["openid.claimed_id"];

        if (!claimedId) {
            return res.status(400).send("SteamID não encontrado.");
        }

        const verificationParams = new URLSearchParams();

        for (const [key, value] of Object.entries(req.query)) {
            verificationParams.append(key, value);
        }

        verificationParams.set(
            "openid.mode",
            "check_authentication"
        );

        const verification = await fetch(STEAM_OPENID, {
            method: "POST",
            headers: {
                "Content-Type":
                    "application/x-www-form-urlencoded"
            },
            body: verificationParams.toString()
        });

        const result = await verification.text();

        if (!result.includes("is_valid:true")) {
            return res.status(403).send(
                "Não foi possível verificar a conta Steam."
            );
        }

        const match = claimedId.match(
            /^https?:\/\/steamcommunity\.com\/openid\/id\/(\d+)$/
        );

        if (!match) {
            return res.status(400).send("SteamID inválido.");
        }

        const steamId = match[1];

        res.redirect(
            `https://steamcommunity.com/profiles/${steamId}`
        );

    } catch (error) {
        console.error(error);
        res.status(500).send("Erro durante o login Steam.");
    }
});

app.listen(PORT, () => {
    console.log(`Servidor a funcionar na porta ${PORT}`);
});
