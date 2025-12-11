/**
 * Main Application
 * Orchestrates the PCA analysis workflow
 */

(function() {
    // State
    let parsedData = null;
    let selectedColumns = [];
    let pcaResults = null;

    // DOM Elements
    const uploadArea = document.getElementById('uploadArea');
    const csvInput = document.getElementById('csvInput');
    const fileInfo = document.getElementById('fileInfo');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const hasHeaderCheckbox = document.getElementById('hasHeader');
    const delimiterSelect = document.getElementById('delimiter');
    const dataPreview = document.getElementById('dataPreview');
    const previewTable = document.getElementById('previewTable');
    const columnSelector = document.getElementById('columnSelector');
    const analysisResults = document.getElementById('analysisResults');

    // Initialize
    function init() {
        setupEventListeners();
        setupTabNavigation();
    }

    // Event Listeners
    function setupEventListeners() {
        // File upload via click
        uploadArea.addEventListener('click', () => csvInput.click());

        // File input change
        csvInput.addEventListener('change', handleFileSelect);

        // Drag and drop
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            const file = e.dataTransfer.files[0];
            if (file && file.name.endsWith('.csv')) {
                processFile(file);
            }
        });

        // Options change
        hasHeaderCheckbox.addEventListener('change', () => {
            if (csvInput.files[0]) {
                processFile(csvInput.files[0]);
            }
        });

        delimiterSelect.addEventListener('change', () => {
            if (csvInput.files[0]) {
                processFile(csvInput.files[0]);
            }
        });

        // Analyze button
        analyzeBtn.addEventListener('click', runAnalysis);

        // Export buttons
        document.getElementById('exportPCScores').addEventListener('click', () => Export.exportPCScores());
        document.getElementById('exportLoadings').addEventListener('click', () => Export.exportLoadings());
        document.getElementById('exportEigenvalues').addEventListener('click', () => Export.exportEigenvalues());
        document.getElementById('exportFullReport').addEventListener('click', () => Export.exportFullReport());
        document.getElementById('exportPDF').addEventListener('click', () => Export.exportPDF());
    }

    // Tab Navigation
    function setupTabNavigation() {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tabId = btn.dataset.tab;
                
                // Update button states
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                // Update content visibility
                document.querySelectorAll('.tab-content').forEach(content => {
                    content.classList.remove('active');
                });
                document.getElementById(tabId).classList.add('active');

                // Resize plots
                setTimeout(() => Visualizations.resizeAllPlots(), 100);
            });
        });
    }

    // Handle file selection
    function handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) {
            processFile(file);
        }
    }

    // Process uploaded file
    function processFile(file) {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            try {
                const content = e.target.result;
                const delimiter = delimiterSelect.value === '\\t' ? '\t' : delimiterSelect.value;
                
                parsedData = CSVParser.parse(content, {
                    delimiter,
                    hasHeader: hasHeaderCheckbox.checked
                });

                // Show file info
                fileInfo.innerHTML = `
                    <span class="success">
                        <i class="fas fa-check-circle"></i> ${file.name} yüklendi
                    </span>
                    <br>
                    <small>${parsedData.rowCount} satır, ${parsedData.columnCount} sütun</small>
                `;
                fileInfo.classList.add('show');

                // Show preview
                showDataPreview();
                
                analyzeBtn.disabled = false;

            } catch (error) {
                alert('Dosya işlenirken hata oluştu: ' + error.message);
                console.error(error);
            }
        };

        reader.readAsText(file);
    }

    // Show data preview
    function showDataPreview() {
        const preview = CSVParser.getPreview(parsedData);
        
        // Create preview table
        let tableHtml = '<table><thead><tr>';
        preview.headers.forEach((h, i) => {
            const type = preview.columnTypes[h];
            const icon = type === 'numeric' ? '🔢' : '📝';
            tableHtml += `<th>${icon} ${h}</th>`;
        });
        tableHtml += '</tr></thead><tbody>';
        
        preview.data.forEach(row => {
            tableHtml += '<tr>';
            row.forEach((cell, i) => {
                const type = preview.columnTypes[preview.headers[i]];
                const cls = type === 'numeric' ? 'numeric-cell' : '';
                tableHtml += `<td class="${cls}">${cell !== null ? cell : '-'}</td>`;
            });
            tableHtml += '</tr>';
        });
        tableHtml += '</tbody></table>';
        
        previewTable.innerHTML = tableHtml;

        // Create column selector
        selectedColumns = [];
        let selectorHtml = '';
        
        parsedData.headers.forEach((header, i) => {
            const type = parsedData.columnTypes[header];
            const isNumeric = type === 'numeric';
            const disabled = !isNumeric ? 'disabled' : '';
            const checked = isNumeric ? 'checked' : '';
            
            if (isNumeric) {
                selectedColumns.push(header);
            }

            selectorHtml += `
                <label class="column-checkbox ${disabled}">
                    <input type="checkbox" value="${header}" ${checked} ${disabled}
                           onchange="window.updateSelectedColumns(this)">
                    <span>${header}</span>
                    <span class="column-type">(${type === 'numeric' ? 'sayısal' : 'kategorik'})</span>
                </label>
            `;
        });
        
        columnSelector.innerHTML = selectorHtml;
        dataPreview.style.display = 'block';
    }

    // Update selected columns (exposed globally)
    window.updateSelectedColumns = function(checkbox) {
        const column = checkbox.value;
        if (checkbox.checked) {
            if (!selectedColumns.includes(column)) {
                selectedColumns.push(column);
            }
        } else {
            selectedColumns = selectedColumns.filter(c => c !== column);
        }
        
        analyzeBtn.disabled = selectedColumns.length < 2;
    };

    // Run PCA Analysis
    function runAnalysis() {
        if (selectedColumns.length < 2) {
            alert('PCA için en az 2 sayısal sütun seçmelisiniz.');
            return;
        }

        try {
            // Get numeric data for selected columns
            const numericData = CSVParser.getNumericData(parsedData, selectedColumns);
            
            // Run PCA
            pcaResults = PCA.calculate(numericData.data, numericData.headers);
            
            // Store for export
            Export.setResults(pcaResults);

            // Display results
            displayResults();
            
            // Show results section
            analysisResults.style.display = 'block';
            
            // Scroll to results
            setTimeout(() => {
                Utils.scrollToElement('step1');
            }, 100);

        } catch (error) {
            alert('Analiz sırasında hata oluştu: ' + error.message);
            console.error(error);
        }
    }

    // Display all results
    function displayResults() {
        displayRawStats();
        displayMeanCentering();
        displayStandardization();
        displayCovarianceMatrix();
        displayCorrelationMatrix();
        displayEigenDecomposition();
        displayExplainedVariance();
        displayPCScores();
        displayLoadings();
        displayPCAIntuition();
        displayBeforeAfterTransform();
        setupVisualizations();
    }

    // Step 1: Raw Statistics
    function displayRawStats() {
        const { rawStats, headers } = pcaResults;
        
        let html = '<div class="table-container"><table><thead><tr>';
        html += '<th>Değişken</th><th>N</th><th>Ortalama</th><th>Std Sapma</th><th>Min</th><th>Max</th><th>Medyan</th><th>Aralık</th>';
        html += '</tr></thead><tbody>';
        
        headers.forEach(header => {
            const s = rawStats[header];
            html += `<tr>
                <td><strong>${header}</strong></td>
                <td>${s.n}</td>
                <td class="numeric-cell">${Utils.formatNumber(s.mean)}</td>
                <td class="numeric-cell">${Utils.formatNumber(s.std)}</td>
                <td class="numeric-cell">${Utils.formatNumber(s.min)}</td>
                <td class="numeric-cell">${Utils.formatNumber(s.max)}</td>
                <td class="numeric-cell">${Utils.formatNumber(s.median)}</td>
                <td class="numeric-cell">${Utils.formatNumber(s.range)}</td>
            </tr>`;
        });
        
        html += '</tbody></table></div>';
        document.getElementById('rawStats').innerHTML = html;
    }

    // Step 2: Mean Centering
    function displayMeanCentering() {
        const { means, centeredData, headers } = pcaResults;
        
        // Display means
        let meansHtml = Utils.createStatsGrid(
            Object.fromEntries(headers.map((h, i) => [`μ(${h})`, means[i]]))
        );
        document.getElementById('meanValues').innerHTML = meansHtml;
        
        // Display centered data preview
        const centeredPreview = Utils.createTable(
            centeredData.slice(0, 5),
            headers,
            { numeric: true, colorize: true }
        );
        document.getElementById('centeredDataTable').innerHTML = centeredPreview;
    }

    // Step 3: Standardization
    function displayStandardization() {
        const { stdDevs, standardizedData, headers } = pcaResults;
        
        // Display std devs
        let stdHtml = Utils.createStatsGrid(
            Object.fromEntries(headers.map((h, i) => [`σ(${h})`, stdDevs[i]]))
        );
        document.getElementById('stdValues').innerHTML = stdHtml;
        
        // Display standardized data preview
        const standardizedPreview = Utils.createTable(
            standardizedData.slice(0, 5),
            headers,
            { numeric: true, colorize: true }
        );
        document.getElementById('standardizedDataTable').innerHTML = standardizedPreview;
    }

    // Step 4: Covariance Matrix
    function displayCovarianceMatrix() {
        const { covarianceMatrix, headers } = pcaResults;
        
        // Table
        const covTable = Utils.createTable(
            covarianceMatrix,
            headers,
            { numeric: true, colorize: true, rowHeaders: headers }
        );
        document.getElementById('covarianceMatrix').innerHTML = covTable;
        
        // Heatmap
        Visualizations.createMatrixHeatmap(
            covarianceMatrix,
            headers,
            'covarianceHeatmap',
            'Kovaryans Matrisi Heatmap'
        );
    }

    // Step 5: Correlation Matrix
    function displayCorrelationMatrix() {
        const { correlationMatrix, headers } = pcaResults;
        
        // Table
        const corrTable = Utils.createTable(
            correlationMatrix,
            headers,
            { numeric: true, colorize: true, rowHeaders: headers }
        );
        document.getElementById('correlationMatrix').innerHTML = corrTable;
        
        // Heatmap
        Visualizations.createMatrixHeatmap(
            correlationMatrix,
            headers,
            'correlationHeatmap',
            'Korelasyon Matrisi Heatmap'
        );
    }

    // Step 6: Eigendecomposition
    function displayEigenDecomposition() {
        const { eigenvalues, eigenvectors, headers } = pcaResults;
        
        // Eigenvalues table
        let evTable = '<div class="table-container"><table><thead><tr>';
        evTable += '<th>Ana Bileşen</th><th>Özdeğer (λ)</th><th>√λ</th></tr></thead><tbody>';
        
        eigenvalues.forEach((ev, i) => {
            evTable += `<tr>
                <td><strong>PC${i + 1}</strong></td>
                <td class="numeric-cell">${Utils.formatNumber(ev)}</td>
                <td class="numeric-cell">${Utils.formatNumber(Math.sqrt(ev))}</td>
            </tr>`;
        });
        evTable += '</tbody></table></div>';
        document.getElementById('eigenvaluesTable').innerHTML = evTable;
        
        // Kaiser criterion info
        const kaiserCount = PCA.kaiserCriterion(eigenvalues);
        evTable += `<p class="hint">Kaiser kriteri (λ > 1) önerisi: <strong>${kaiserCount}</strong> bileşen</p>`;
        
        // Eigenvectors table
        const pcHeaders = eigenvectors[0].map((_, i) => `PC${i + 1}`);
        const eigTable = Utils.createTable(
            eigenvectors,
            pcHeaders,
            { numeric: true, colorize: true, rowHeaders: headers }
        );
        document.getElementById('eigenvectorsTable').innerHTML = eigTable;
    }

    // Step 7: Explained Variance
    function displayExplainedVariance() {
        const { explainedVariance, eigenvalues } = pcaResults;
        
        // Variance table
        let varTable = '<div class="table-container"><table><thead><tr>';
        varTable += '<th>PC</th><th>Özdeğer</th><th>Varyans (%)</th><th>Kümülatif (%)</th><th></th></tr></thead><tbody>';
        
        eigenvalues.forEach((ev, i) => {
            const barWidth = explainedVariance.individual[i];
            varTable += `<tr>
                <td><strong>PC${i + 1}</strong></td>
                <td class="numeric-cell">${Utils.formatNumber(ev)}</td>
                <td class="numeric-cell">${Utils.formatNumber(explainedVariance.individual[i], 2)}%</td>
                <td class="numeric-cell">${Utils.formatNumber(explainedVariance.cumulative[i], 2)}%</td>
                <td style="width: 150px;">
                    <div style="background: #d8d4cc; height: 20px; border-radius: 4px;">
                        <div style="background: linear-gradient(90deg, #1e3a5f, #2d5a8a); width: ${barWidth}%; height: 100%; border-radius: 4px;"></div>
                    </div>
                </td>
            </tr>`;
        });
        varTable += '</tbody></table></div>';
        
        // Add recommendations
        const for80 = PCA.componentsFor80Variance(explainedVariance.cumulative);
        varTable += `<p class="hint">%80 varyans için önerilen bileşen sayısı: <strong>${for80}</strong></p>`;
        
        document.getElementById('varianceTable').innerHTML = varTable;
        
        // Elbow plot with dimensionality reduction insight
        Visualizations.createElbowPlot(explainedVariance.individual, 'elbowPlot');
        
        // Scree plot
        Visualizations.createScreePlot(eigenvalues, 'screeePlot');
        
        // Cumulative variance plot
        Visualizations.createCumulativeVariancePlot(
            explainedVariance.individual,
            explainedVariance.cumulative,
            'cumulativeVariancePlot'
        );
    }

    // Step 8: PC Scores
    function displayPCScores() {
        const { pcScores } = pcaResults;
        const pcHeaders = pcScores[0].map((_, i) => `PC${i + 1}`);
        
        const scoresTable = Utils.createTable(
            pcScores.slice(0, 5),
            pcHeaders,
            { numeric: true, colorize: true }
        );
        document.getElementById('pcScoresTable').innerHTML = scoresTable;
    }

    // Step 9: Loadings
    function displayLoadings() {
        const { loadings, headers } = pcaResults;
        const pcHeaders = loadings[0].map((_, i) => `PC${i + 1}`);
        
        const loadingsTable = Utils.createTable(
            loadings,
            pcHeaders,
            { numeric: true, colorize: true, rowHeaders: headers }
        );
        document.getElementById('loadingsTable').innerHTML = loadingsTable;
        
        // Loadings heatmap
        Visualizations.createLoadingsHeatmap(loadings, headers, 'loadingsHeatmap');
    }

    // Step 10: PCA Intuition - Variance Maximization Plot
    function displayPCAIntuition() {
        const { standardizedData, eigenvectors, means, headers } = pcaResults;
        
        // Get original (non-standardized) data for visualization
        const numericData = CSVParser.getNumericData(parsedData, selectedColumns);
        
        // Create the PCA intuition plot
        Visualizations.createPCAIntuitionPlot(
            numericData.data,
            eigenvectors,
            means,
            headers,
            'pcaIntuitionPlot'
        );
    }

    // Step 11: Before/After Transformation Plots
    function displayBeforeAfterTransform() {
        const { pcScores, headers } = pcaResults;
        
        // Get original data for "before" plot
        const numericData = CSVParser.getNumericData(parsedData, selectedColumns);
        
        // Create before plot (original axes)
        Visualizations.createBeforeTransformPlot(
            numericData.data,
            headers,
            'beforeTransformPlot'
        );
        
        // Create after plot (PC axes)
        Visualizations.createAfterTransformPlot(
            pcScores,
            'afterTransformPlot'
        );
    }

    // Step 12: Setup interactive visualizations
    function setupVisualizations() {
        const { pcScores, loadings, headers, p } = pcaResults;
        const numPCs = Math.min(p, pcScores[0].length);
        
        // Populate axis selectors
        const xAxis = document.getElementById('xAxis');
        const yAxis = document.getElementById('yAxis');
        const xAxis3d = document.getElementById('xAxis3d');
        const yAxis3d = document.getElementById('yAxis3d');
        const zAxis3d = document.getElementById('zAxis3d');
        
        [xAxis, yAxis, xAxis3d, yAxis3d, zAxis3d].forEach(select => {
            select.innerHTML = '';
            for (let i = 0; i < numPCs; i++) {
                const option = document.createElement('option');
                option.value = i;
                option.textContent = `PC${i + 1}`;
                select.appendChild(option);
            }
        });
        
        // Set default selections
        xAxis.value = 0;
        yAxis.value = 1;
        xAxis3d.value = 0;
        yAxis3d.value = 1;
        zAxis3d.value = numPCs > 2 ? 2 : 1;
        
        // Initial plots
        update2DPlot();
        update3DPlot();
        updateBiplot();
        
        // Add change listeners
        xAxis.addEventListener('change', update2DPlot);
        yAxis.addEventListener('change', update2DPlot);
        xAxis3d.addEventListener('change', update3DPlot);
        yAxis3d.addEventListener('change', update3DPlot);
        zAxis3d.addEventListener('change', update3DPlot);
    }

    function update2DPlot() {
        const xIdx = parseInt(document.getElementById('xAxis').value);
        const yIdx = parseInt(document.getElementById('yAxis').value);
        Visualizations.create2DScatter(pcaResults.pcScores, xIdx, yIdx, 'scatter2dPlot');
    }

    function update3DPlot() {
        const xIdx = parseInt(document.getElementById('xAxis3d').value);
        const yIdx = parseInt(document.getElementById('yAxis3d').value);
        const zIdx = parseInt(document.getElementById('zAxis3d').value);
        Visualizations.create3DScatter(pcaResults.pcScores, xIdx, yIdx, zIdx, 'scatter3dPlot');
    }

    function updateBiplot() {
        Visualizations.createBiplot(
            pcaResults.pcScores,
            pcaResults.loadings,
            pcaResults.headers,
            'biplotPlot'
        );
    }

    // Initialize on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
