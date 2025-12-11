/**
 * Visualization Module
 * Creates interactive charts using Plotly.js
 */

const Visualizations = {
    /**
     * Default Plotly layout settings
     */
    defaultLayout: {
        font: {
            family: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif'
        },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        margin: { t: 50, r: 30, b: 50, l: 60 }
    },

    /**
     * Default Plotly config
     */
    defaultConfig: {
        responsive: true,
        displayModeBar: true,
        modeBarButtonsToRemove: ['lasso2d', 'select2d'],
        displaylogo: false
    },

    /**
     * Create heatmap for covariance/correlation matrix
     */
    createMatrixHeatmap(matrix, labels, containerId, title) {
        const trace = {
            z: matrix,
            x: labels,
            y: labels,
            type: 'heatmap',
            colorscale: [
                [0, '#c53030'],
                [0.5, '#fefcf3'],
                [1, '#1e3a5f']
            ],
            showscale: true,
            hoverongaps: false,
            hovertemplate: '%{y} - %{x}<br>Değer: %{z:.4f}<extra></extra>'
        };

        // Add annotations
        const annotations = [];
        for (let i = 0; i < matrix.length; i++) {
            for (let j = 0; j < matrix[0].length; j++) {
                annotations.push({
                    x: labels[j],
                    y: labels[i],
                    text: matrix[i][j].toFixed(2),
                    showarrow: false,
                    font: {
                        color: Math.abs(matrix[i][j]) > 0.5 ? 'white' : 'black',
                        size: 10
                    }
                });
            }
        }

        const layout = {
            ...this.defaultLayout,
            title: {
                text: title,
                font: { size: 16 }
            },
            annotations,
            xaxis: { side: 'bottom' },
            yaxis: { autorange: 'reversed' }
        };

        Plotly.newPlot(containerId, [trace], layout, this.defaultConfig);
    },

    /**
     * Create Scree Plot
     */
    createScreePlot(eigenvalues, containerId) {
        const pcLabels = eigenvalues.map((_, i) => `PC${i + 1}`);

        const trace = {
            x: pcLabels,
            y: eigenvalues,
            type: 'scatter',
            mode: 'lines+markers',
            marker: {
                size: 12,
                color: '#1e3a5f'
            },
            line: {
                color: '#1e3a5f',
                width: 2
            },
            name: 'Özdeğer',
            hovertemplate: '%{x}<br>Özdeğer: %{y:.4f}<extra></extra>'
        };

        // Kaiser criterion line
        const kaiserLine = {
            x: pcLabels,
            y: Array(eigenvalues.length).fill(1),
            type: 'scatter',
            mode: 'lines',
            line: {
                color: '#ef4444',
                width: 2,
                dash: 'dash'
            },
            name: 'Kaiser Kriteri (λ=1)'
        };

        const layout = {
            ...this.defaultLayout,
            title: {
                text: 'Scree Plot (Özdeğerler)',
                font: { size: 16 }
            },
            xaxis: {
                title: 'Ana Bileşen',
                gridcolor: '#e2e8f0'
            },
            yaxis: {
                title: 'Özdeğer',
                gridcolor: '#e2e8f0'
            },
            showlegend: true,
            legend: {
                x: 0.7,
                y: 0.95
            }
        };

        Plotly.newPlot(containerId, [trace, kaiserLine], layout, this.defaultConfig);
    },

    /**
     * Create Elbow Plot with annotation - Bar chart showing variance with elbow point
     */
    createElbowPlot(individual, containerId) {
        const pcLabels = individual.map((_, i) => `PC${i + 1}`);
        
        // Find elbow point (largest drop in variance)
        let elbowIndex = 0;
        let maxDrop = 0;
        for (let i = 0; i < individual.length - 1; i++) {
            const drop = individual[i] - individual[i + 1];
            if (drop > maxDrop) {
                maxDrop = drop;
                elbowIndex = i + 1; // Point after the drop
            }
        }

        // Create color array - highlight important components
        const colors = individual.map((_, i) => 
            i < elbowIndex ? '#1e3a5f' : '#d8d4cc'
        );

        const barTrace = {
            x: pcLabels,
            y: individual,
            type: 'bar',
            marker: {
                color: colors,
                line: {
                    color: '#0d1b2a',
                    width: 1
                }
            },
            hovertemplate: '%{x}<br>Açıklanan Varyans: %{y:.2f}%<extra></extra>'
        };

        // Elbow point annotation
        const annotations = [{
            x: pcLabels[elbowIndex],
            y: individual[elbowIndex],
            xref: 'x',
            yref: 'y',
            text: 'Dirsek Noktası:<br>Önemli bileşenleri<br>seçmek için bir ipucu',
            showarrow: true,
            arrowhead: 2,
            arrowsize: 1,
            arrowwidth: 2,
            arrowcolor: '#c9a227',
            ax: 60,
            ay: -60,
            bgcolor: '#fef9e7',
            bordercolor: '#c9a227',
            borderwidth: 2,
            borderpad: 8,
            font: {
                size: 11,
                color: '#7c6b1a'
            }
        }];

        // Add arrow line pointing to elbow
        const arrowTrace = {
            x: [pcLabels[elbowIndex]],
            y: [individual[elbowIndex] + 2],
            type: 'scatter',
            mode: 'markers',
            marker: {
                size: 15,
                color: '#c9a227',
                symbol: 'triangle-down'
            },
            showlegend: false,
            hoverinfo: 'skip'
        };

        const layout = {
            ...this.defaultLayout,
            title: {
                text: 'Açıklanan Varyans (Özdeğer) - Boyut İndirgeme',
                font: { size: 16 }
            },
            xaxis: {
                title: 'Temel Bileşenler',
                gridcolor: '#e2e8f0'
            },
            yaxis: {
                title: 'Açıklanan Varyans (Özdeğer)',
                gridcolor: '#e2e8f0'
            },
            annotations,
            showlegend: false
        };

        Plotly.newPlot(containerId, [barTrace, arrowTrace], layout, this.defaultConfig);
        
        return elbowIndex; // Return elbow index for use elsewhere
    },

    /**
     * Create cumulative variance plot
     */
    createCumulativeVariancePlot(individual, cumulative, containerId) {
        const pcLabels = individual.map((_, i) => `PC${i + 1}`);

        const barTrace = {
            x: pcLabels,
            y: individual,
            type: 'bar',
            name: 'Bireysel Varyans (%)',
            marker: {
                color: '#1e3a5f'
            },
            hovertemplate: '%{x}<br>Varyans: %{y:.2f}%<extra></extra>'
        };

        const lineTrace = {
            x: pcLabels,
            y: cumulative,
            type: 'scatter',
            mode: 'lines+markers',
            name: 'Kümülatif Varyans (%)',
            marker: {
                size: 10,
                color: '#3d8b6e'
            },
            line: {
                color: '#3d8b6e',
                width: 2
            },
            yaxis: 'y2',
            hovertemplate: '%{x}<br>Kümülatif: %{y:.2f}%<extra></extra>'
        };

        // 80% threshold line
        const thresholdLine = {
            x: pcLabels,
            y: Array(pcLabels.length).fill(80),
            type: 'scatter',
            mode: 'lines',
            name: '80% Eşiği',
            line: {
                color: '#c9a227',
                width: 2,
                dash: 'dash'
            },
            yaxis: 'y2'
        };

        const layout = {
            ...this.defaultLayout,
            title: {
                text: 'Açıklanan Varyans',
                font: { size: 16 }
            },
            xaxis: {
                title: 'Ana Bileşen',
                gridcolor: '#e2e8f0'
            },
            yaxis: {
                title: 'Bireysel Varyans (%)',
                gridcolor: '#e2e8f0',
                range: [0, Math.max(...individual) * 1.1]
            },
            yaxis2: {
                title: 'Kümülatif Varyans (%)',
                overlaying: 'y',
                side: 'right',
                range: [0, 105]
            },
            showlegend: true,
            legend: {
                x: 0.5,
                y: -0.2,
                orientation: 'h'
            },
            barmode: 'group'
        };

        Plotly.newPlot(containerId, [barTrace, lineTrace, thresholdLine], layout, this.defaultConfig);
    },

    /**
     * Create 2D scatter plot of PC scores
     */
    create2DScatter(pcScores, xIndex, yIndex, containerId, labels = null) {
        const x = pcScores.map(row => row[xIndex]);
        const y = pcScores.map(row => row[yIndex]);

        const trace = {
            x,
            y,
            type: 'scatter',
            mode: 'markers',
            marker: {
                size: 10,
                color: '#2d5a8a',
                opacity: 0.7,
                line: {
                    color: '#0d1b2a',
                    width: 1
                }
            },
            text: labels || x.map((_, i) => `Nokta ${i + 1}`),
            hovertemplate: '%{text}<br>PC' + (xIndex + 1) + ': %{x:.4f}<br>PC' + (yIndex + 1) + ': %{y:.4f}<extra></extra>'
        };

        const layout = {
            ...this.defaultLayout,
            title: {
                text: `PC${xIndex + 1} vs PC${yIndex + 1}`,
                font: { size: 16 }
            },
            xaxis: {
                title: `PC${xIndex + 1}`,
                gridcolor: '#e2e8f0',
                zeroline: true,
                zerolinecolor: '#94a3b8'
            },
            yaxis: {
                title: `PC${yIndex + 1}`,
                gridcolor: '#e2e8f0',
                zeroline: true,
                zerolinecolor: '#94a3b8'
            },
            hovermode: 'closest'
        };

        Plotly.newPlot(containerId, [trace], layout, this.defaultConfig);
    },

    /**
     * Create 3D scatter plot of PC scores
     */
    create3DScatter(pcScores, xIndex, yIndex, zIndex, containerId, labels = null) {
        const trace = {
            x: pcScores.map(row => row[xIndex]),
            y: pcScores.map(row => row[yIndex]),
            z: pcScores.map(row => row[zIndex]),
            type: 'scatter3d',
            mode: 'markers',
            marker: {
                size: 6,
                color: '#2d5a8a',
                opacity: 0.8,
                line: {
                    color: '#0d1b2a',
                    width: 0.5
                }
            },
            text: labels || pcScores.map((_, i) => `Nokta ${i + 1}`),
            hovertemplate: '%{text}<br>PC' + (xIndex + 1) + ': %{x:.4f}<br>PC' + (yIndex + 1) + ': %{y:.4f}<br>PC' + (zIndex + 1) + ': %{z:.4f}<extra></extra>'
        };

        const layout = {
            ...this.defaultLayout,
            title: {
                text: `3D PCA Plot`,
                font: { size: 16 }
            },
            scene: {
                xaxis: { title: `PC${xIndex + 1}` },
                yaxis: { title: `PC${yIndex + 1}` },
                zaxis: { title: `PC${zIndex + 1}` },
                camera: {
                    eye: { x: 1.5, y: 1.5, z: 1.5 }
                }
            }
        };

        Plotly.newPlot(containerId, [trace], layout, this.defaultConfig);
    },

    /**
     * Create biplot (PC scores + loadings)
     */
    createBiplot(pcScores, loadings, variableNames, containerId, xIndex = 0, yIndex = 1) {
        const traces = [];

        // Scores scatter
        const scoreTrace = {
            x: pcScores.map(row => row[xIndex]),
            y: pcScores.map(row => row[yIndex]),
            type: 'scatter',
            mode: 'markers',
            marker: {
                size: 8,
                color: '#2d5a8a',
                opacity: 0.6
            },
            name: 'Gözlemler',
            hovertemplate: 'PC' + (xIndex + 1) + ': %{x:.3f}<br>PC' + (yIndex + 1) + ': %{y:.3f}<extra></extra>'
        };
        traces.push(scoreTrace);

        // Loading vectors
        const scale = Math.max(
            ...pcScores.map(row => Math.abs(row[xIndex])),
            ...pcScores.map(row => Math.abs(row[yIndex]))
        ) / Math.max(
            ...loadings.map(row => Math.abs(row[xIndex])),
            ...loadings.map(row => Math.abs(row[yIndex]))
        ) * 0.8;

        // Arrow annotations
        const annotations = variableNames.map((name, i) => ({
            x: loadings[i][xIndex] * scale,
            y: loadings[i][yIndex] * scale,
            ax: 0,
            ay: 0,
            xref: 'x',
            yref: 'y',
            axref: 'x',
            ayref: 'y',
            text: name,
            showarrow: true,
            arrowhead: 2,
            arrowsize: 1.5,
            arrowwidth: 2,
            arrowcolor: '#c9a227',
            font: {
                color: '#c9a227',
                size: 12
            }
        }));

        const layout = {
            ...this.defaultLayout,
            title: {
                text: 'Biplot',
                font: { size: 16 }
            },
            xaxis: {
                title: `PC${xIndex + 1}`,
                gridcolor: '#e2e8f0',
                zeroline: true,
                zerolinecolor: '#94a3b8'
            },
            yaxis: {
                title: `PC${yIndex + 1}`,
                gridcolor: '#e2e8f0',
                zeroline: true,
                zerolinecolor: '#94a3b8'
            },
            annotations,
            showlegend: true
        };

        Plotly.newPlot(containerId, traces, layout, this.defaultConfig);
    },

    /**
     * Create loadings heatmap
     */
    createLoadingsHeatmap(loadings, variableNames, containerId) {
        const pcLabels = loadings[0].map((_, i) => `PC${i + 1}`);

        const trace = {
            z: loadings,
            x: pcLabels,
            y: variableNames,
            type: 'heatmap',
            colorscale: [
                [0, '#c53030'],
                [0.5, '#fefcf3'],
                [1, '#1e3a5f']
            ],
            showscale: true,
            hoverongaps: false,
            hovertemplate: '%{y} → %{x}<br>Yükleme: %{z:.4f}<extra></extra>'
        };

        // Add annotations
        const annotations = [];
        for (let i = 0; i < loadings.length; i++) {
            for (let j = 0; j < loadings[0].length; j++) {
                annotations.push({
                    x: pcLabels[j],
                    y: variableNames[i],
                    text: loadings[i][j].toFixed(2),
                    showarrow: false,
                    font: {
                        color: Math.abs(loadings[i][j]) > 0.5 ? 'white' : 'black',
                        size: 10
                    }
                });
            }
        }

        const layout = {
            ...this.defaultLayout,
            title: {
                text: 'Yüklemeler (Loadings) Heatmap',
                font: { size: 16 }
            },
            annotations,
            xaxis: { side: 'bottom' },
            yaxis: { autorange: 'reversed' }
        };

        Plotly.newPlot(containerId, [trace], layout, this.defaultConfig);
    },

    /**
     * Create Feature Importance Bar Chart
     */
    createFeatureImportancePlot(featureImportance, containerId) {
        // Sort by importance (descending)
        const sorted = [...featureImportance].sort((a, b) => b.importance - a.importance);
        
        const colors = sorted.map((_, i) => {
            if (i < 3) return '#1e3a5f'; // Top 3 - navy
            return '#415a77'; // Others - lighter navy
        });

        const trace = {
            x: sorted.map(f => f.importance),
            y: sorted.map(f => f.name),
            type: 'bar',
            orientation: 'h',
            marker: {
                color: colors,
                line: {
                    color: '#0d1b2a',
                    width: 1
                }
            },
            text: sorted.map(f => `${f.importance.toFixed(1)}%`),
            textposition: 'outside',
            textfont: {
                size: 11,
                color: '#1a2a3a'
            },
            hovertemplate: '%{y}<br>Önem: %{x:.2f}%<extra></extra>'
        };

        const layout = {
            ...this.defaultLayout,
            title: {
                text: 'Özellik Önem Sıralaması',
                font: { size: 16 }
            },
            xaxis: {
                title: 'Önem Skoru (%)',
                gridcolor: '#e2e8f0',
                range: [0, Math.max(...sorted.map(f => f.importance)) * 1.2]
            },
            yaxis: {
                title: '',
                gridcolor: '#e2e8f0',
                autorange: 'reversed'
            },
            margin: { l: 120, r: 60, t: 50, b: 50 },
            showlegend: false
        };

        Plotly.newPlot(containerId, [trace], layout, this.defaultConfig);
    },

    /**
     * Create PCA Intuition Plot - Shows data with principal direction line
     * Like the first image: scatter plot with the main variance direction
     */
    createPCAIntuitionPlot(data, eigenvectors, means, headers, containerId) {
        // Use first two variables for 2D visualization
        const x = data.map(row => row[0]);
        const y = data.map(row => row[1]);

        // Scatter trace
        const scatterTrace = {
            x,
            y,
            type: 'scatter',
            mode: 'markers',
            marker: {
                size: 8,
                color: '#2d5a8a',
                opacity: 0.6
            },
            name: 'Veri Noktaları',
            hovertemplate: `${headers[0]}: %{x:.2f}<br>${headers[1]}: %{y:.2f}<extra></extra>`
        };

        // Calculate the principal direction line (PC1)
        const pc1 = [eigenvectors[0][0], eigenvectors[1][0]];
        
        // Get data range for line extension
        const xMin = Math.min(...x);
        const xMax = Math.max(...x);
        const xRange = xMax - xMin;
        
        // Create line points along PC1 direction
        const lineScale = xRange * 0.8;
        const centerX = means[0];
        const centerY = means[1];
        
        // Normalize the eigenvector
        const norm = Math.sqrt(pc1[0] * pc1[0] + pc1[1] * pc1[1]);
        const pc1Norm = [pc1[0] / norm, pc1[1] / norm];

        const lineX = [
            centerX - pc1Norm[0] * lineScale,
            centerX + pc1Norm[0] * lineScale
        ];
        const lineY = [
            centerY - pc1Norm[1] * lineScale,
            centerY + pc1Norm[1] * lineScale
        ];

        // PC1 direction line
        const lineTrace = {
            x: lineX,
            y: lineY,
            type: 'scatter',
            mode: 'lines',
            line: {
                color: '#c9a227',
                width: 3
            },
            name: 'PC1 (En Yüksek Varyans Yönü)'
        };

        // PC2 direction (perpendicular)
        const pc2 = [eigenvectors[0][1], eigenvectors[1][1]];
        const pc2Norm = [pc2[0] / Math.sqrt(pc2[0] * pc2[0] + pc2[1] * pc2[1]), 
                        pc2[1] / Math.sqrt(pc2[0] * pc2[0] + pc2[1] * pc2[1])];
        const line2Scale = lineScale * 0.5;
        
        const line2Trace = {
            x: [centerX - pc2Norm[0] * line2Scale, centerX + pc2Norm[0] * line2Scale],
            y: [centerY - pc2Norm[1] * line2Scale, centerY + pc2Norm[1] * line2Scale],
            type: 'scatter',
            mode: 'lines',
            line: {
                color: '#3d8b6e',
                width: 2,
                dash: 'dash'
            },
            name: 'PC2 (İkincil Varyans Yönü)'
        };

        // Center point
        const centerTrace = {
            x: [centerX],
            y: [centerY],
            type: 'scatter',
            mode: 'markers',
            marker: {
                size: 12,
                color: '#c53030',
                symbol: 'x',
                line: { width: 2 }
            },
            name: 'Ortalama (Merkez)'
        };

        const layout = {
            ...this.defaultLayout,
            title: {
                text: 'Varyans Maksimizasyonu: PCA Sezgiselliği',
                font: { size: 16 }
            },
            xaxis: {
                title: headers[0],
                gridcolor: '#e2e8f0',
                zeroline: true,
                zerolinecolor: '#94a3b8'
            },
            yaxis: {
                title: headers[1],
                gridcolor: '#e2e8f0',
                zeroline: true,
                zerolinecolor: '#94a3b8',
                scaleanchor: 'x',
                scaleratio: 1
            },
            showlegend: true,
            legend: {
                x: 0,
                y: -0.15,
                orientation: 'h'
            }
        };

        Plotly.newPlot(containerId, [scatterTrace, lineTrace, line2Trace, centerTrace], layout, this.defaultConfig);
    },

    /**
     * Create Before Transformation Plot (Original axes)
     */
    createBeforeTransformPlot(data, headers, containerId) {
        const x = data.map(row => row[0]);
        const y = data.map(row => row[1]);

        const scatterTrace = {
            x,
            y,
            type: 'scatter',
            mode: 'markers',
            marker: {
                size: 7,
                color: '#2d5a8a',
                opacity: 0.6
            },
            hovertemplate: `${headers[0]}: %{x:.2f}<br>${headers[1]}: %{y:.2f}<extra></extra>`
        };

        // Add original axis lines
        const xRange = [Math.min(...x), Math.max(...x)];
        const yRange = [Math.min(...y), Math.max(...y)];
        const maxRange = Math.max(xRange[1] - xRange[0], yRange[1] - yRange[0]) / 2 * 1.2;
        const centerX = (xRange[0] + xRange[1]) / 2;
        const centerY = (yRange[0] + yRange[1]) / 2;

        // X axis line (gray dashed)
        const xAxisLine = {
            x: [centerX - maxRange, centerX + maxRange],
            y: [centerY, centerY],
            type: 'scatter',
            mode: 'lines',
            line: { color: '#94a3b8', width: 2, dash: 'dash' },
            showlegend: false,
            hoverinfo: 'skip'
        };

        // Y axis line (gray dashed)
        const yAxisLine = {
            x: [centerX, centerX],
            y: [centerY - maxRange, centerY + maxRange],
            type: 'scatter',
            mode: 'lines',
            line: { color: '#94a3b8', width: 2, dash: 'dash' },
            showlegend: false,
            hoverinfo: 'skip'
        };

        const layout = {
            ...this.defaultLayout,
            title: {
                text: 'Orijinal Eksenler (Naive Baz)',
                font: { size: 14 }
            },
            xaxis: {
                title: headers[0],
                gridcolor: '#e2e8f0',
                zeroline: false
            },
            yaxis: {
                title: headers[1],
                gridcolor: '#e2e8f0',
                zeroline: false,
                scaleanchor: 'x',
                scaleratio: 1
            },
            showlegend: false,
            margin: { t: 40, r: 20, b: 50, l: 50 }
        };

        Plotly.newPlot(containerId, [xAxisLine, yAxisLine, scatterTrace], layout, this.defaultConfig);
    },

    /**
     * Create After Transformation Plot (PC axes)
     */
    createAfterTransformPlot(pcScores, containerId) {
        const x = pcScores.map(row => row[0]);
        const y = pcScores.map(row => row[1]);

        const scatterTrace = {
            x,
            y,
            type: 'scatter',
            mode: 'markers',
            marker: {
                size: 7,
                color: '#2d5a8a',
                opacity: 0.6
            },
            hovertemplate: 'PC1: %{x:.2f}<br>PC2: %{y:.2f}<extra></extra>'
        };

        // Calculate range for axis lines
        const xRange = [Math.min(...x), Math.max(...x)];
        const yRange = [Math.min(...y), Math.max(...y)];
        const maxRange = Math.max(xRange[1] - xRange[0], yRange[1] - yRange[0]) / 2 * 1.2;

        // PC1 axis line (horizontal - gold/accent)
        const pc1AxisLine = {
            x: [-maxRange, maxRange],
            y: [0, 0],
            type: 'scatter',
            mode: 'lines',
            line: { color: '#c9a227', width: 2 },
            showlegend: false,
            hoverinfo: 'skip'
        };

        // PC2 axis line (vertical - green)
        const pc2AxisLine = {
            x: [0, 0],
            y: [-maxRange, maxRange],
            type: 'scatter',
            mode: 'lines',
            line: { color: '#3d8b6e', width: 2 },
            showlegend: false,
            hoverinfo: 'skip'
        };

        const layout = {
            ...this.defaultLayout,
            title: {
                text: 'Temel Bileşenler Bazı',
                font: { size: 14 }
            },
            xaxis: {
                title: 'Temel Bileşen 1',
                gridcolor: '#e2e8f0',
                zeroline: false
            },
            yaxis: {
                title: 'Temel Bileşen 2',
                gridcolor: '#e2e8f0',
                zeroline: false,
                scaleanchor: 'x',
                scaleratio: 1
            },
            showlegend: false,
            margin: { t: 40, r: 20, b: 50, l: 50 }
        };

        Plotly.newPlot(containerId, [pc1AxisLine, pc2AxisLine, scatterTrace], layout, this.defaultConfig);
    },

    /**
     * Update existing plot
     */
    updatePlot(containerId, updates) {
        Plotly.update(containerId, updates);
    },

    /**
     * Resize all plots (for responsive behavior)
     */
    resizeAllPlots() {
        const plots = document.querySelectorAll('.js-plotly-plot');
        plots.forEach(plot => {
            Plotly.Plots.resize(plot);
        });
    }
};

// Handle window resize
window.addEventListener('resize', Utils.debounce(() => {
    Visualizations.resizeAllPlots();
}, 250));
