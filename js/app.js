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
        displayFeatureImportance();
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

    // Step 10: Feature Importance
    function displayFeatureImportance() {
        const { featureImportance, headers } = pcaResults;
        
        // Create importance table with bars
        let tableHTML = '<div class="importance-list">';
        
        featureImportance.forEach((feature, index) => {
            const rankClass = index < 3 ? 'top-3' : 'other';
            tableHTML += `
                <div class="importance-bar">
                    <span class="importance-rank ${rankClass}">${feature.rank}</span>
                    <span class="importance-bar-label">${feature.name}</span>
                    <div class="importance-bar-container">
                        <div class="importance-bar-track">
                            <div class="importance-bar-fill" style="width: ${feature.importance}%;"></div>
                        </div>
                        <span class="importance-bar-value">${feature.importance.toFixed(1)}%</span>
                    </div>
                </div>
            `;
        });
        
        tableHTML += '</div>';
        document.getElementById('featureImportanceTable').innerHTML = tableHTML;
        
        // Create bar chart
        Visualizations.createFeatureImportancePlot(featureImportance, 'featureImportancePlot');
        
        // Generate insights
        const top3 = featureImportance.slice(0, 3);
        const bottom = featureImportance[featureImportance.length - 1];
        const top3Total = top3.reduce((sum, f) => sum + f.importance, 0);
        
        let insightsHTML = `
            <h4><i class="fas fa-lightbulb"></i> Önemli Bulgular</h4>
            <ul>
                <li><span class="highlight">${top3[0].name}</span> en önemli özellik olup, toplam varyansın <span class="highlight">%${top3[0].importance.toFixed(1)}</span>'ini açıklamaktadır.</li>
                <li>En önemli 3 özellik (<span class="highlight">${top3.map(f => f.name).join(', ')}</span>) birlikte varyansın <span class="highlight">%${top3Total.toFixed(1)}</span>'ini açıklamaktadır.</li>
                <li><span class="highlight">${bottom.name}</span> en az katkı sağlayan özellik olup, sadece <span class="highlight">%${bottom.importance.toFixed(1)}</span> katkı sağlamaktadır.</li>
                ${featureImportance.length > 4 ? `<li>Boyut indirgeme yapılacaksa, düşük önemli özellikler (<%5) çıkarılabilir.</li>` : ''}
            </ul>
        `;
        document.getElementById('importanceInsights').innerHTML = insightsHTML;
    }

    // Step 11: PCA Intuition - Variance Maximization Plot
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

    // Step 12: Before/After Transformation Plots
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

    // Step 13: Setup interactive visualizations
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
        
        // Otomatik scatter plot yorumlama
        analyzeScatterPattern(pcaResults.pcScores, xIdx, yIdx);
    }
    
    function analyzeScatterPattern(pcScores, xIdx, yIdx) {
        const container = document.getElementById('scatterAnalysis');
        if (!container) return;
        
        const xData = pcScores.map(row => row[xIdx]);
        const yData = pcScores.map(row => row[yIdx]);
        const n = xData.length;
        
        // İstatistiksel hesaplamalar
        const xMean = xData.reduce((a, b) => a + b, 0) / n;
        const yMean = yData.reduce((a, b) => a + b, 0) / n;
        const xStd = Math.sqrt(xData.reduce((sum, x) => sum + Math.pow(x - xMean, 2), 0) / n);
        const yStd = Math.sqrt(yData.reduce((sum, y) => sum + Math.pow(y - yMean, 2), 0) / n);
        
        // Korelasyon hesaplama
        let correlation = 0;
        for (let i = 0; i < n; i++) {
            correlation += (xData[i] - xMean) * (yData[i] - yMean);
        }
        correlation = correlation / (n * xStd * yStd);
        
        // Aykırı değer tespiti (3 sigma kuralı)
        const outliers = [];
        for (let i = 0; i < n; i++) {
            const zX = Math.abs((xData[i] - xMean) / xStd);
            const zY = Math.abs((yData[i] - yMean) / yStd);
            if (zX > 2.5 || zY > 2.5) {
                outliers.push(i + 1);
            }
        }
        
        // Kümeleme analizi (basit sezgisel)
        const spreadX = (Math.max(...xData) - Math.min(...xData)) / xStd;
        const spreadY = (Math.max(...yData) - Math.min(...yData)) / yStd;
        const spreadRatio = Math.max(spreadX, spreadY) / Math.min(spreadX, spreadY);
        
        // Varyans açıklama oranları (individual içinde yüzde olarak)
        const variances = pcaResults.explainedVariance.individual || [];
        const pc1Var = (variances[xIdx] || 0) / 100; // Yüzdeyi orana çevir
        const pc2Var = (variances[yIdx] || 0) / 100;
        const totalVar = pc1Var + pc2Var;
        
        // Yorumlar oluştur
        let insights = [];
        
        // Varyans yorumu
        if (totalVar >= 0.8) {
            insights.push({
                type: 'success',
                icon: 'fa-check-circle',
                text: `Bu iki bileşen toplam varyansın %${(totalVar * 100).toFixed(1)}'ini açıklıyor - çok iyi bir temsil!`
            });
        } else if (totalVar >= 0.5) {
            insights.push({
                type: 'info',
                icon: 'fa-info-circle',
                text: `Bu iki bileşen varyansın %${(totalVar * 100).toFixed(1)}'ini açıklıyor - makul düzeyde temsil.`
            });
        } else {
            insights.push({
                type: 'warning',
                icon: 'fa-exclamation-triangle',
                text: `Bu iki bileşen varyansın yalnızca %${(totalVar * 100).toFixed(1)}'ini açıklıyor - diğer bileşenleri de inceleyin.`
            });
        }
        
        // Korelasyon yorumu
        if (Math.abs(correlation) < 0.1) {
            insights.push({
                type: 'success',
                icon: 'fa-arrows-alt',
                text: 'Bileşenler arasında korelasyon yok (r=' + correlation.toFixed(3) + ') - PCA doğru çalışıyor, bileşenler ortogonal.'
            });
        } else if (Math.abs(correlation) > 0.3) {
            insights.push({
                type: 'warning',
                icon: 'fa-link',
                text: 'Dikkat: Görünür korelasyon (r=' + correlation.toFixed(3) + ') - bu veri yapısından kaynaklanıyor olabilir.'
            });
        }
        
        // Yayılım yorumu
        if (spreadRatio > 3) {
            insights.push({
                type: 'info',
                icon: 'fa-arrows-alt-h',
                text: 'Veri bir eksende daha fazla yayılım gösteriyor - bu eksendeki varyans daha yüksek.'
            });
        }
        
        // Aykırı değer yorumu
        if (outliers.length > 0) {
            const outlierText = outliers.length <= 5 
                ? `Gözlem ${outliers.join(', ')}` 
                : `${outliers.length} gözlem`;
            insights.push({
                type: 'warning',
                icon: 'fa-exclamation-circle',
                text: `Potansiyel aykırı değerler tespit edildi: ${outlierText}. Bu noktaları incelemeniz önerilir.`
            });
        } else {
            insights.push({
                type: 'success',
                icon: 'fa-check',
                text: 'Belirgin aykırı değer tespit edilmedi - veri homojen dağılıyor.'
            });
        }
        
        // Küme/dağılım yorumu
        if (spreadRatio < 1.5 && Math.abs(correlation) < 0.1) {
            insights.push({
                type: 'info',
                icon: 'fa-circle',
                text: 'Veri noktaları dairesel/düzgün dağılım gösteriyor - homojen bir yapı var.'
            });
        }
        
        // HTML oluştur
        let html = '<h4><i class="fas fa-robot"></i> Otomatik Dağılım Analizi</h4>';
        html += '<div class="scatter-insights">';
        
        insights.forEach(insight => {
            html += `
                <div class="insight-item insight-${insight.type}">
                    <i class="fas ${insight.icon}"></i>
                    <span>${insight.text}</span>
                </div>
            `;
        });
        
        html += '</div>';
        
        // Özet istatistikler
        html += `
            <div class="scatter-stats">
                <div class="stat-item">
                    <span class="stat-label">Veri Sayısı:</span>
                    <span class="stat-value">${n}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Korelasyon:</span>
                    <span class="stat-value">${correlation.toFixed(4)}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Toplam Açıklanan Varyans:</span>
                    <span class="stat-value">%${(totalVar * 100).toFixed(2)}</span>
                </div>
            </div>
        `;
        
        container.innerHTML = html;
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
