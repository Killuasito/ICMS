import { useState } from "react";
import * as XLSX from 'xlsx';

export default function App() {
  const [xmlInputs, setXmlInputs] = useState([]);
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");
  const [doneNNFs, setDoneNNFs] = useState(new Set());

  function toggleDone(nNF) {
    setDoneNNFs(prev => {
      const newSet = new Set(prev);
      if (newSet.has(nNF)) {
        newSet.delete(nNF);
      } else {
        newSet.add(nNF);
      }
      return newSet;
    });
  }

  function handleFileUpload(e) {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const newXmlInputs = [];
    let filesRead = 0;

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        newXmlInputs.push({ name: file.name, content: event.target.result });
        filesRead++;
        if (filesRead === files.length) {
          setXmlInputs(newXmlInputs);
        }
      };
      reader.readAsText(file);
    });
  }

  function exportToExcel() {
    if (!results) return;

    const data = [
      ['Nota', 'ICMS MONO', 'ICMS'],
      ...results.files.map(file => [
        file.nNF,
        file.icmsMonoRetTotal.toFixed(2).replace('.', ','),
        file.icmsNormalTotal.toFixed(2).replace('.', ',')
      ])
    ];

    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'ICMS');
    XLSX.writeFile(wb, 'icms_export.xlsx');
  }

  function parseXML() {
    try {
      setError("");
      const parsedResults = [];
      let grandNormalTotal = 0;
      let grandMonoRetTotal = 0;

      xmlInputs.forEach((xmlInput) => {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlInput.content, "text/xml");

        const parserError = xmlDoc.getElementsByTagName("parsererror");
        if (parserError.length > 0) {
          throw new Error(`XML inválido no arquivo: ${xmlInput.name}`);
        }

        const nNFNode = xmlDoc.getElementsByTagName("nNF")[0];
        const nNF = nNFNode ? nNFNode.textContent.trim() : xmlInput.name;

        const itens = Array.from(xmlDoc.getElementsByTagName("det"));

        let icmsNormalTotal = 0;
        let icmsMonoRetTotal = 0;

        const detalhes = itens.map((item, index) => {
          let normal = 0;
          let monoRet = 0;

          const vICMSNodes = item.getElementsByTagName("vICMS");
          for (let node of vICMSNodes) {
            normal += parseFloat(node.textContent || 0);
          }

          const vICMSMonoRetNodes =
            item.getElementsByTagName("vICMSMonoRet");
          for (let node of vICMSMonoRetNodes) {
            monoRet += parseFloat(node.textContent || 0);
          }

          icmsNormalTotal += normal;
          icmsMonoRetTotal += monoRet;

          return {
            item: index + 1,
            normal,
            monoRet,
          };
        });

        parsedResults.push({
          nNF,
          detalhes,
          icmsNormalTotal,
          icmsMonoRetTotal,
        });

        grandNormalTotal += icmsNormalTotal;
        grandMonoRetTotal += icmsMonoRetTotal;
      });

      setResults({
        files: parsedResults,
        grandNormalTotal,
        grandMonoRetTotal,
      });
      setDoneNNFs(new Set()); // Reset done status for new results
    } catch (err) {
      setError(err.message);
      setResults(null);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-8">
      <div className="max-w-5xl mx-auto bg-zinc-900 p-8 rounded-2xl shadow-2xl border border-zinc-800">
        <h1 className="text-3xl font-bold mb-6">
          Leitor de XML NF-e - ICMS
        </h1>

        <div className="flex gap-4 mb-4">
          <input
            type="file"
            accept=".xml"
            multiple
            onChange={handleFileUpload}
            className="block w-full text-sm text-zinc-400
            file:mr-4 file:py-2 file:px-4
            file:rounded-lg file:border-0
            file:text-sm file:font-semibold
            file:bg-blue-600 file:text-white
            hover:file:bg-blue-700"
          />
        </div>

        <button
          onClick={parseXML}
          disabled={xmlInputs.length === 0}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 transition px-6 py-2 rounded-lg font-semibold"
        >
          Processar XMLs
        </button>

        {error && (
          <div className="mt-4 text-red-500 font-semibold">
            {error}
          </div>
        )}

        {results && (
          <div className="mt-8 space-y-6">
            {results.grandMonoRetTotal > 0 && (
              <div className="bg-red-900/40 border border-red-600 p-4 rounded-xl">
                <h2 className="text-red-400 font-bold text-lg">
                  NFs contêm ICMS Monofásico Retido
                </h2>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-zinc-800 p-6 rounded-xl border border-zinc-700">
                <h2 className="text-blue-400 font-semibold">
                  ICMS Normal Total (Todos os Arquivos)
                </h2>
                <p className="text-2xl font-bold mt-2">
                  R$ {results.grandNormalTotal.toFixed(2)}
                </p>
              </div>

              <div className="bg-red-900/40 border border-red-600 p-6 rounded-xl">
                <h2 className="text-red-400 font-semibold">
                  ICMS Monofásico Retido Total (Todos os Arquivos)
                </h2>
                <p className="text-2xl font-bold mt-2 text-red-300">
                  R$ {results.grandMonoRetTotal.toFixed(2)}
                </p>
              </div>
            </div>

            <button
              onClick={exportToExcel}
              className="bg-green-600 hover:bg-green-700 transition px-6 py-2 rounded-lg font-semibold"
            >
              Exportar para Planilha
            </button>

            {results.files.map((fileResult, fileIndex) => (
              <div key={fileIndex} className={`bg-zinc-800 p-6 rounded-xl border border-zinc-700 ${doneNNFs.has(fileResult.nNF) ? 'opacity-50' : ''}`}>
                <div className="flex items-center gap-4 mb-4">
                  <input
                    type="checkbox"
                    checked={doneNNFs.has(fileResult.nNF)}
                    onChange={() => toggleDone(fileResult.nNF)}
                    className="w-5 h-5 text-blue-600 bg-zinc-700 border-zinc-600 rounded focus:ring-blue-500"
                  />
                  <h3 className="text-xl font-semibold">
                    Nota Fiscal: {fileResult.nNF}
                  </h3>
                </div>

                <div className="grid md:grid-cols-2 gap-4 mb-4">
                  <div className="bg-zinc-700 p-4 rounded-lg">
                    <h4 className="text-blue-400 font-medium">
                      ICMS Normal
                    </h4>
                    <p className="text-lg font-bold">
                      R$ {fileResult.icmsNormalTotal.toFixed(2)}
                    </p>
                  </div>

                  <div className="bg-red-900/40 border border-red-600 p-4 rounded-lg">
                    <h4 className="text-red-400 font-medium">
                      ICMS Monofásico Retido
                    </h4>
                    <p className="text-lg font-bold text-red-300">
                      R$ {fileResult.icmsMonoRetTotal.toFixed(2)}
                    </p>
                  </div>
                </div>

                <h4 className="text-lg font-semibold mb-3">
                  Detalhamento por Item
                </h4>

                <div className="space-y-2">
                  {fileResult.detalhes.map((d, i) => (
                    <div
                      key={i}
                      className="bg-zinc-700 border border-zinc-600 p-3 rounded-lg flex justify-between items-center"
                    >
                      <span className="font-medium">
                        Item {d.item}
                      </span>

                      <div className="flex gap-6 text-sm">
                        <span className="text-blue-400">
                          Normal: R$ {d.normal.toFixed(2)}
                        </span>

                        <span
                          className={
                            d.monoRet > 0
                              ? "text-red-400 font-semibold"
                              : "text-zinc-500"
                          }
                        >
                          Mono Retido: R$ {d.monoRet.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
