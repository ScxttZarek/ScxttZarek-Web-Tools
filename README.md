# ScxttZarek Web Tools

**v0.1.1-beta · 10 utilitários no navegador**

Ferramentas estáticas e locais, sem contas, anúncios, analytics, chamadas a API remotas ou banco de dados. O visual segue a identidade escura e laranja do ScxttZarek.

## Executar

Use Python 3 para iniciar um servidor local:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abra `http://127.0.0.1:8000` no navegador. Use o servidor HTTP local para compatibilidade com o worker e a política de segurança. Alguns navegadores podem restringir scripts ao abrir index.html diretamente.

| Ferramenta | Função |
|---|---|
| Image Compressor | JPEG, PNG e WebP; redimensiona e permite baixar, sem enviar a imagem. Limite 25 MiB / 40 megapixels (após a decodificação) |
| QR Code Generator | QR em PNG para texto/URL, até 1000 bytes UTF-8 |
| Password Generator | Geração usando Web Crypto, com grupos de caracteres |
| JSON Formatter | Validação e formatação preservando números grandes e chaves duplicadas |
| Color Picker | Conversão com entrada HEX, RGB ou HSL |
| Base64 Tool | Codificação e decodificação UTF-8 |
| Regex Tester | Worker com timeout de 1 s e limites de entrada |
| Text Compare | Diff de linhas (até 400 linhas por texto) |
| Unit Converter | Comprimento, massa, tempo e temperatura |
| Pomodoro | Temporizador com pausa e reinício |

## Testes

```sh
node --test test-core.js
npm install
npx playwright install chromium
npm run test:browser
```

20 testes de lógica passaram localmente, ampliando a cobertura de precisão do JSON, RGB/HSL, Unicode e limites, tamanho de imagens, formatos inválidos, conversão e QR. Três QRs (URL, Unicode e 1000 bytes) foram decodificados independentemente com ZBar. O workflow testa as interfaces em Chromium, Firefox e WebKit; consulte Actions para o resultado do commit. O ambiente local não tinha binário Chromium utilizável.

Beta: nem todos os dispositivos e versões de navegador foram testados. A política CSP limita a comunicação de rede; ela não transforma a aplicação em uma ferramenta auditada. A compressão depende do codec disponível no navegador e pode aumentar o tamanho (a ferramenta informa isso). O temporizador não mantém estado ao fechar/trocar de ferramenta. O QR usa a biblioteca de Kazuhiko Arase adaptada pelo qrcode-terminal; veja THIRD_PARTY_LICENSES.txt.
