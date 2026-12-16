# ScxttZarek Web Tools

**v0.1.0-beta · 10 utilitários no navegador**

Ferramentas estáticas e locais, sem contas, anúncios, analytics, chamadas a API remotas ou banco de dados. O visual segue a identidade escura e laranja do ScxttZarek.

## Executar

Use Python 3 para iniciar um servidor local:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abra `http://127.0.0.1:8000` no navegador. A maioria dos utilitários também abre diretamente no arquivo index.html; o Regex Tester requer HTTP local para criar o worker.

| Ferramenta | Função |
|---|---|
| Image Compressor | JPEG, PNG e WebP; redimensiona e permite baixar, sem enviar a imagem |
| QR Code Generator | QR em PNG para texto/URL, até 1000 bytes UTF-8 |
| Password Generator | Geração usando Web Crypto, com grupos de caracteres |
| JSON Formatter | Validação e formatação |
| Color Picker | HEX, RGB e HSL |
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

10 testes de lógica passaram localmente (JSON, cores, Base64, senha, diff, conversão, regex, QR e temporizador). Um QR gerado também foi decodificado independentemente com ZBar. O teste de interface Playwright foi preparado, mas o ambiente local não tinha um binário Chromium utilizável. O workflow executa os testes de navegador em CI quando disponível.

Beta: a compatibilidade com todos os navegadores e dispositivos não foi verificada. A compressão depende do codec disponível no navegador e pode aumentar o tamanho (a ferramenta informa isso). O temporizador não mantém estado ao fechar/trocar de ferramenta. O QR usa a biblioteca de Kazuhiko Arase adaptada pelo qrcode-terminal; veja THIRD_PARTY_LICENSES.txt.
