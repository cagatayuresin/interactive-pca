/**
 * Export Module
 * Handles exporting results in various formats
 */

const Export = {
    /**
     * Store PCA results for export
     */
    pcaResults: null,

    /**
     * Set PCA results
     */
    setResults(results) {
        this.pcaResults = results;
    },

    /**
     * Export PC scores as CSV
     */
    exportPCScores() {
        if (!this.pcaResults) return;

        const { pcScores, headers } = this.pcaResults;
        const pcHeaders = pcScores[0].map((_, i) => `PC${i + 1}`);
        
        const csv = Utils.arrayToCSV(pcScores, pcHeaders);
        Utils.downloadFile(csv, 'pca_scores.csv');
    },

    /**
     * Export loadings as CSV
     */
    exportLoadings() {
        if (!this.pcaResults) return;

        const { loadings, headers } = this.pcaResults;
        const pcHeaders = ['Variable', ...loadings[0].map((_, i) => `PC${i + 1}`)];
        
        const dataWithHeaders = loadings.map((row, i) => [headers[i], ...row]);
        const csv = Utils.arrayToCSV(dataWithHeaders, pcHeaders);
        Utils.downloadFile(csv, 'pca_loadings.csv');
    },

    /**
     * Export eigenvalues as CSV
     */
    exportEigenvalues() {
        if (!this.pcaResults) return;

        const { explainedVariance } = this.pcaResults;
        const headers = ['PC', 'Eigenvalue', 'Variance (%)', 'Cumulative (%)'];
        
        const data = explainedVariance.eigenvalues.map((ev, i) => [
            `PC${i + 1}`,
            ev,
            explainedVariance.individual[i],
            explainedVariance.cumulative[i]
        ]);

        const csv = Utils.arrayToCSV(data, headers);
        Utils.downloadFile(csv, 'pca_eigenvalues.csv');
    },

    /**
     * Export full report as JSON
     */
    exportFullReport() {
        if (!this.pcaResults) return;

        const report = {
            metadata: {
                generatedAt: new Date().toISOString(),
                tool: 'Interactive PCA Analyzer',
                variables: this.pcaResults.headers,
                observations: this.pcaResults.n
            },
            statistics: {
                rawStats: this.pcaResults.rawStats,
                means: this.pcaResults.means,
                standardDeviations: this.pcaResults.stdDevs
            },
            matrices: {
                covariance: this.pcaResults.covarianceMatrix,
                correlation: this.pcaResults.correlationMatrix
            },
            eigenAnalysis: {
                eigenvalues: this.pcaResults.eigenvalues,
                eigenvectors: this.pcaResults.eigenvectors,
                explainedVariance: this.pcaResults.explainedVariance
            },
            results: {
                loadings: this.pcaResults.loadings,
                pcScores: this.pcaResults.pcScores
            }
        };

        const json = JSON.stringify(report, null, 2);
        Utils.downloadFile(json, 'pca_full_report.json', 'application/json');
    },

    /**
     * Export as PDF (generates printable view)
     */
    exportPDF() {
        // Create a printable version
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>PCA Analiz Raporu</title>
                <style>
                    body {
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        max-width: 900px;
                        margin: 0 auto;
                        padding: 20px;
                        color: #333;
                    }
                    h1 {
                        color: #4f46e5;
                        border-bottom: 2px solid #4f46e5;
                        padding-bottom: 10px;
                    }
                    h2 {
                        color: #374151;
                        margin-top: 30px;
                    }
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin: 15px 0;
                        font-size: 12px;
                    }
                    th, td {
                        border: 1px solid #ddd;
                        padding: 8px;
                        text-align: center;
                    }
                    th {
                        background-color: #4f46e5;
                        color: white;
                    }
                    tr:nth-child(even) {
                        background-color: #f9f9f9;
                    }
                    .metadata {
                        background: #f3f4f6;
                        padding: 15px;
                        border-radius: 8px;
                        margin-bottom: 20px;
                    }
                    .positive { color: #10b981; }
                    .negative { color: #ef4444; }
                    @media print {
                        body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
                    }
                </style>
            </head>
            <body>
                <h1>🔬 PCA Analiz Raporu</h1>
                <div class="metadata">
                    <strong>Tarih:</strong> ${new Date().toLocaleString('tr-TR')}<br>
                    <strong>Değişken Sayısı:</strong> ${this.pcaResults.p}<br>
                    <strong>Gözlem Sayısı:</strong> ${this.pcaResults.n}<br>
                    <strong>Değişkenler:</strong> ${this.pcaResults.headers.join(', ')}
                </div>

                <h2>1. Ham Veri İstatistikleri</h2>
                ${this.generateStatsTable()}

                <h2>2. Ortalamalar ve Standart Sapmalar</h2>
                ${this.generateMeansTable()}

                <h2>3. Kovaryans Matrisi</h2>
                ${this.generateMatrixTable(this.pcaResults.covarianceMatrix, this.pcaResults.headers)}

                <h2>4. Korelasyon Matrisi</h2>
                ${this.generateMatrixTable(this.pcaResults.correlationMatrix, this.pcaResults.headers)}

                <h2>5. Özdeğerler ve Açıklanan Varyans</h2>
                ${this.generateEigenTable()}

                <h2>6. Özvektörler</h2>
                ${this.generateEigenvectorsTable()}

                <h2>7. Yüklemeler (Loadings)</h2>
                ${this.generateLoadingsTable()}

                <h2>8. Ana Bileşen Skorları (İlk 10)</h2>
                ${this.generateScoresTable()}

                <script>
                    window.onload = function() { window.print(); }
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
    },

    /**
     * Generate HTML table for statistics
     */
    generateStatsTable() {
        const { rawStats, headers } = this.pcaResults;
        let html = '<table><tr><th>Değişken</th><th>N</th><th>Ortalama</th><th>Std Sapma</th><th>Min</th><th>Max</th><th>Medyan</th></tr>';
        
        headers.forEach(header => {
            const s = rawStats[header];
            html += `<tr>
                <td><strong>${header}</strong></td>
                <td>${s.n}</td>
                <td>${s.mean.toFixed(4)}</td>
                <td>${s.std.toFixed(4)}</td>
                <td>${s.min.toFixed(4)}</td>
                <td>${s.max.toFixed(4)}</td>
                <td>${s.median.toFixed(4)}</td>
            </tr>`;
        });
        
        html += '</table>';
        return html;
    },

    /**
     * Generate means and std table
     */
    generateMeansTable() {
        const { means, stdDevs, headers } = this.pcaResults;
        let html = '<table><tr><th>Değişken</th><th>Ortalama (μ)</th><th>Standart Sapma (σ)</th></tr>';
        
        headers.forEach((header, i) => {
            html += `<tr>
                <td><strong>${header}</strong></td>
                <td>${means[i].toFixed(6)}</td>
                <td>${stdDevs[i].toFixed(6)}</td>
            </tr>`;
        });
        
        html += '</table>';
        return html;
    },

    /**
     * Generate matrix table
     */
    generateMatrixTable(matrix, headers) {
        let html = '<table><tr><th></th>';
        headers.forEach(h => html += `<th>${h}</th>`);
        html += '</tr>';
        
        matrix.forEach((row, i) => {
            html += `<tr><th>${headers[i]}</th>`;
            row.forEach(val => {
                const cls = val > 0 ? 'positive' : val < 0 ? 'negative' : '';
                html += `<td class="${cls}">${val.toFixed(4)}</td>`;
            });
            html += '</tr>';
        });
        
        html += '</table>';
        return html;
    },

    /**
     * Generate eigenvalues table
     */
    generateEigenTable() {
        const { explainedVariance } = this.pcaResults;
        let html = '<table><tr><th>PC</th><th>Özdeğer</th><th>Varyans (%)</th><th>Kümülatif (%)</th></tr>';
        
        explainedVariance.eigenvalues.forEach((ev, i) => {
            html += `<tr>
                <td><strong>PC${i + 1}</strong></td>
                <td>${ev.toFixed(4)}</td>
                <td>${explainedVariance.individual[i].toFixed(2)}%</td>
                <td>${explainedVariance.cumulative[i].toFixed(2)}%</td>
            </tr>`;
        });
        
        html += '</table>';
        return html;
    },

    /**
     * Generate eigenvectors table
     */
    generateEigenvectorsTable() {
        const { eigenvectors, headers } = this.pcaResults;
        const pcHeaders = eigenvectors[0].map((_, i) => `PC${i + 1}`);
        
        let html = '<table><tr><th>Değişken</th>';
        pcHeaders.forEach(h => html += `<th>${h}</th>`);
        html += '</tr>';
        
        eigenvectors.forEach((row, i) => {
            html += `<tr><th>${headers[i]}</th>`;
            row.forEach(val => {
                const cls = val > 0 ? 'positive' : val < 0 ? 'negative' : '';
                html += `<td class="${cls}">${val.toFixed(4)}</td>`;
            });
            html += '</tr>';
        });
        
        html += '</table>';
        return html;
    },

    /**
     * Generate loadings table
     */
    generateLoadingsTable() {
        const { loadings, headers } = this.pcaResults;
        const pcHeaders = loadings[0].map((_, i) => `PC${i + 1}`);
        
        let html = '<table><tr><th>Değişken</th>';
        pcHeaders.forEach(h => html += `<th>${h}</th>`);
        html += '</tr>';
        
        loadings.forEach((row, i) => {
            html += `<tr><th>${headers[i]}</th>`;
            row.forEach(val => {
                const cls = val > 0 ? 'positive' : val < 0 ? 'negative' : '';
                html += `<td class="${cls}">${val.toFixed(4)}</td>`;
            });
            html += '</tr>';
        });
        
        html += '</table>';
        return html;
    },

    /**
     * Generate PC scores table
     */
    generateScoresTable() {
        const { pcScores } = this.pcaResults;
        const pcHeaders = pcScores[0].map((_, i) => `PC${i + 1}`);
        const displayScores = pcScores.slice(0, 10);
        
        let html = '<table><tr><th>Gözlem</th>';
        pcHeaders.forEach(h => html += `<th>${h}</th>`);
        html += '</tr>';
        
        displayScores.forEach((row, i) => {
            html += `<tr><td><strong>${i + 1}</strong></td>`;
            row.forEach(val => {
                const cls = val > 0 ? 'positive' : val < 0 ? 'negative' : '';
                html += `<td class="${cls}">${val.toFixed(4)}</td>`;
            });
            html += '</tr>';
        });
        
        html += '</table>';
        return html;
    }
};
