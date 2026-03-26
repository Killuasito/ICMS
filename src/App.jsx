import { useState, useRef } from "react";
import * as XLSX from "xlsx";
import {
  HiOutlineDocumentText,
  HiOutlineCloudUpload,
  HiOutlineCheckCircle,
  HiOutlineExclamationCircle,
  HiOutlineDownload,
  HiOutlineLightningBolt,
  HiOutlineX,
} from "react-icons/hi";

function fmt(value) {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function App() {
  const [xmlInputs, setXmlInputs] = useState([]);
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");
  const [doneNNFs, setDoneNNFs] = useState(new Set());
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  function toggleDone(nNF) {
    setDoneNNFs((prev) => {
      const next = new Set(prev);
      next.has(nNF) ? next.delete(nNF) : next.add(nNF);
      return next;
    });
  }

  function readFiles(files) {
    if (files.length === 0) return;
    const newXmlInputs = [];
    let filesRead = 0;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        newXmlInputs.push({ name: file.name, content: event.target.result });
        filesRead++;
        if (filesRead === files.length) setXmlInputs(newXmlInputs);
      };
      reader.readAsText(file);
    });
  }

  function handleFileUpload(e) {
    readFiles(e.target.files);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const xmlFiles = Array.from(e.dataTransfer.files).filter((f) =>
      f.name.endsWith(".xml")
    );
    readFiles(xmlFiles);
  }

  function clearFiles() {
    setXmlInputs([]);
    setResults(null);
    setError("");
    setDoneNNFs(new Set());
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function exportToExcel() {
    if (!results) return;
    const data = [
      ["Nota", "ICMS MONO", "ICMS"],
      ...results.files.map((file) => [
        file.nNF,
        file.icmsMonoRetTotal.toFixed(2).replace(".", ","),
        file.icmsNormalTotal.toFixed(2).replace(".", ","),
      ]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "ICMS");
    XLSX.writeFile(wb, "icms_export.xlsx");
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

        if (xmlDoc.getElementsByTagName("parsererror").length > 0)
          throw new Error(`XML inválido no arquivo: ${xmlInput.name}`);

        const nNFNode = xmlDoc.getElementsByTagName("nNF")[0];
        const nNF = nNFNode ? nNFNode.textContent.trim() : xmlInput.name;

        const itens = Array.from(xmlDoc.getElementsByTagName("det"));
        let icmsNormalTotal = 0;
        let icmsMonoRetTotal = 0;

        const detalhes = itens.map((item, index) => {
          let normal = 0;
          let monoRet = 0;

          for (let node of item.getElementsByTagName("vICMS"))
            normal += parseFloat(node.textContent || 0);
          for (let node of item.getElementsByTagName("vICMSMonoRet"))
            monoRet += parseFloat(node.textContent || 0);

          icmsNormalTotal += normal;
          icmsMonoRetTotal += monoRet;
          return { item: index + 1, normal, monoRet };
        });

        parsedResults.push({ nNF, detalhes, icmsNormalTotal, icmsMonoRetTotal });
        grandNormalTotal += icmsNormalTotal;
        grandMonoRetTotal += icmsMonoRetTotal;
      });

      setResults({ files: parsedResults, grandNormalTotal, grandMonoRetTotal });
      setDoneNNFs(new Set());
    } catch (err) {
      setError(err.message);
      setResults(null);
    }
  }

  const doneCount = doneNNFs.size;
  const totalCount = results?.files.length ?? 0;
  const hasMonoRet = results && results.grandMonoRetTotal > 0;

  return (
    <div className="min-h-screen bg-[#0d0f14] text-zinc-100 font-sans antialiased">
      {/* Top bar */}
      <header className="border-b border-white/5 bg-[#111318]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-blue-600/20 border border-blue-500/30">
            <HiOutlineDocumentText className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h1 className="text-base font-semibold leading-tight tracking-tight">
              Leitor NF-e
            </h1>
            <p className="text-xs text-zinc-500">Análise de ICMS em XML</p>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        {/* Upload section */}
        <section className="bg-[#111318] border border-white/5 rounded-2xl p-6 space-y-5">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">
            Importar Arquivos
          </h2>

          {/* Drop zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed py-10 cursor-pointer transition-all duration-200
              ${isDragging
                ? "border-blue-500 bg-blue-500/5"
                : "border-white/10 hover:border-white/20 hover:bg-white/[0.02]"
              }`}
          >
            <div className={`flex items-center justify-center w-12 h-12 rounded-full transition-colors ${isDragging ? "bg-blue-500/20" : "bg-white/5"}`}>
              <HiOutlineCloudUpload className={`w-6 h-6 transition-colors ${isDragging ? "text-blue-400" : "text-zinc-500"}`} />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-zinc-300">
                {isDragging ? "Solte os arquivos aqui" : "Arraste arquivos XML ou clique para selecionar"}
              </p>
              <p className="text-xs text-zinc-600 mt-1">Apenas arquivos .xml são aceitos</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xml"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>

          {/* File list */}
          {xmlInputs.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
                  {xmlInputs.length} arquivo{xmlInputs.length !== 1 ? "s" : ""} selecionado{xmlInputs.length !== 1 ? "s" : ""}
                </p>
                <button
                  onClick={clearFiles}
                  className="text-xs text-zinc-600 hover:text-zinc-400 transition flex items-center gap-1"
                >
                  <HiOutlineX className="w-3.5 h-3.5" />
                  Limpar
                </button>
              </div>
              <ul className="space-y-1 max-h-40 overflow-y-auto pr-1">
                {xmlInputs.map((f, i) => (
                  <li key={i} className="flex items-center gap-2.5 text-sm bg-white/[0.03] border border-white/5 rounded-lg px-3 py-2">
                    <HiOutlineDocumentText className="w-4 h-4 text-zinc-500 shrink-0" />
                    <span className="text-zinc-300 truncate">{f.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={parseXML}
              disabled={xmlInputs.length === 0}
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-600 disabled:cursor-not-allowed transition-colors px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              <HiOutlineLightningBolt className="w-4 h-4" />
              Processar XMLs
            </button>

            {results && (
              <button
                onClick={exportToExcel}
                className="inline-flex items-center gap-2 bg-emerald-700 hover:bg-emerald-600 transition-colors px-5 py-2.5 rounded-xl text-sm font-semibold"
              >
                <HiOutlineDownload className="w-4 h-4" />
                Exportar Planilha
              </button>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl px-4 py-3 text-sm">
              <HiOutlineExclamationCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </section>

        {/* Results */}
        {results && (
          <section className="space-y-6">
            {/* Alert */}
            {hasMonoRet && (
              <div className="flex items-center gap-3 bg-amber-500/10 border border-amber-500/30 rounded-xl px-5 py-3.5">
                <HiOutlineExclamationCircle className="w-5 h-5 text-amber-400 shrink-0" />
                <p className="text-sm font-medium text-amber-300">
                  Uma ou mais NFs contêm <strong>ICMS Monofásico Retido</strong> — verifique os itens marcados em vermelho.
                </p>
              </div>
            )}

            {/* Summary cards */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-[#111318] border border-white/5 rounded-2xl p-5 space-y-1">
                <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">NFs processadas</p>
                <p className="text-3xl font-bold text-zinc-100">{totalCount}</p>
                {totalCount > 0 && (
                  <p className="text-xs text-zinc-600">{doneCount} de {totalCount} concluídas</p>
                )}
              </div>

              <div className="bg-[#111318] border border-blue-500/20 rounded-2xl p-5 space-y-1">
                <p className="text-xs text-blue-500 uppercase tracking-wider font-medium">ICMS Normal Total</p>
                <p className="text-3xl font-bold text-zinc-100">R$ {fmt(results.grandNormalTotal)}</p>
                <p className="text-xs text-zinc-600">soma de todos os arquivos</p>
              </div>

              <div className={`bg-[#111318] rounded-2xl p-5 space-y-1 border ${hasMonoRet ? "border-red-500/30" : "border-white/5"}`}>
                <p className={`text-xs uppercase tracking-wider font-medium ${hasMonoRet ? "text-red-400" : "text-zinc-500"}`}>
                  ICMS Mono Retido Total
                </p>
                <p className={`text-3xl font-bold ${hasMonoRet ? "text-red-300" : "text-zinc-100"}`}>
                  R$ {fmt(results.grandMonoRetTotal)}
                </p>
                <p className="text-xs text-zinc-600">soma de todos os arquivos</p>
              </div>
            </div>

            {/* Progress bar */}
            {totalCount > 0 && (
              <div className="bg-[#111318] border border-white/5 rounded-2xl px-5 py-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Progresso de conferência</span>
                  <span>{doneCount}/{totalCount}</span>
                </div>
                <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all duration-500"
                    style={{ width: `${(doneCount / totalCount) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {/* NF cards */}
            <div className="space-y-4">
              {results.files.map((fileResult, fileIndex) => {
                const isDone = doneNNFs.has(fileResult.nNF);
                return (
                  <div
                    key={fileIndex}
                    className={`bg-[#111318] border rounded-2xl overflow-hidden transition-opacity duration-300 ${
                      isDone ? "border-white/5 opacity-50" : "border-white/5"
                    }`}
                  >
                    {/* NF header */}
                    <div className="flex items-center gap-4 px-5 py-4 border-b border-white/5">
                      <button
                        onClick={() => toggleDone(fileResult.nNF)}
                        className={`flex items-center justify-center w-6 h-6 rounded-full border-2 transition-colors shrink-0 ${
                          isDone
                            ? "border-emerald-500 bg-emerald-500/20 text-emerald-400"
                            : "border-white/20 hover:border-blue-400"
                        }`}
                        aria-label="Marcar como concluída"
                      >
                        {isDone && <HiOutlineCheckCircle className="w-4 h-4" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-zinc-600 uppercase tracking-wider font-medium">Nota Fiscal</p>
                        <p className="text-base font-semibold truncate">{fileResult.nNF}</p>
                      </div>
                      <div className="flex items-center gap-6 text-sm shrink-0">
                        <div className="text-right">
                          <p className="text-xs text-zinc-600">ICMS Normal</p>
                          <p className="font-semibold text-blue-300">R$ {fmt(fileResult.icmsNormalTotal)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-zinc-600">Mono Retido</p>
                          <p className={`font-semibold ${fileResult.icmsMonoRetTotal > 0 ? "text-red-400" : "text-zinc-500"}`}>
                            R$ {fmt(fileResult.icmsMonoRetTotal)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Items table */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-xs text-zinc-600 uppercase tracking-wider border-b border-white/5">
                            <th className="text-left px-5 py-3 font-medium w-20">Item</th>
                            <th className="text-right px-5 py-3 font-medium">ICMS Normal</th>
                            <th className="text-right px-5 py-3 font-medium">Mono Retido</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.04]">
                          {fileResult.detalhes.map((d, i) => (
                            <tr
                              key={i}
                              className={`transition-colors ${d.monoRet > 0 ? "bg-red-500/5" : "hover:bg-white/[0.02]"}`}
                            >
                              <td className="px-5 py-2.5 text-zinc-400 font-medium">#{String(d.item).padStart(2, "0")}</td>
                              <td className="px-5 py-2.5 text-right text-blue-300 font-mono">
                                R$ {fmt(d.normal)}
                              </td>
                              <td className={`px-5 py-2.5 text-right font-mono ${d.monoRet > 0 ? "text-red-400 font-semibold" : "text-zinc-700"}`}>
                                {d.monoRet > 0 ? `R$ ${fmt(d.monoRet)}` : "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-white/5 mt-16">
        <div className="max-w-6xl mx-auto px-6 py-4 text-xs text-zinc-700 text-center">
          Leitor NF-e · Análise ICMS
        </div>
      </footer>
    </div>
  );
}
