/**
 * PCA Calculation Engine
 * Performs Principal Component Analysis with detailed step-by-step calculations
 */

const PCA = {
    /**
     * Main PCA calculation
     */
    calculate(data, headers) {
        const n = data.length;
        const p = headers.length;

        if (n < 2) {
            throw new Error('PCA için en az 2 satır veri gerekli.');
        }
        if (p < 2) {
            throw new Error('PCA için en az 2 sütun gerekli.');
        }

        // Step 1: Calculate raw statistics
        const rawStats = this.calculateRawStats(data, headers);

        // Step 2: Mean centering
        const { centeredData, means } = this.meanCenter(data);

        // Step 3: Standardization
        const { standardizedData, stdDevs } = this.standardize(data, means);

        // Step 4: Covariance matrix
        const covarianceMatrix = this.calculateCovarianceMatrix(standardizedData);

        // Step 5: Correlation matrix
        const correlationMatrix = this.calculateCorrelationMatrix(data);

        // Step 6: Eigendecomposition
        const { eigenvalues, eigenvectors } = this.eigenDecomposition(covarianceMatrix);

        // Step 7: Explained variance
        const explainedVariance = this.calculateExplainedVariance(eigenvalues);

        // Step 8: Principal component scores
        const pcScores = this.calculatePCScores(standardizedData, eigenvectors);

        // Step 9: Loadings
        const loadings = this.calculateLoadings(eigenvectors, eigenvalues);

        // Step 10: Feature Importance
        const featureImportance = this.calculateFeatureImportance(loadings, explainedVariance.individual, headers);

        return {
            rawStats,
            means,
            centeredData,
            stdDevs,
            standardizedData,
            covarianceMatrix,
            correlationMatrix,
            eigenvalues,
            eigenvectors,
            explainedVariance,
            pcScores,
            loadings,
            featureImportance,
            n,
            p,
            headers
        };
    },

    /**
     * Calculate raw statistics for each variable
     */
    calculateRawStats(data, headers) {
        const stats = {};
        const p = headers.length;

        for (let j = 0; j < p; j++) {
            const column = data.map(row => row[j]);
            stats[headers[j]] = {
                n: column.length,
                mean: Utils.mean(column),
                std: Utils.std(column),
                min: Utils.min(column),
                max: Utils.max(column),
                median: Utils.median(column),
                range: Utils.max(column) - Utils.min(column)
            };
        }

        return stats;
    },

    /**
     * Mean center the data
     */
    meanCenter(data) {
        const n = data.length;
        const p = data[0].length;
        const means = [];
        
        // Calculate means for each column
        for (let j = 0; j < p; j++) {
            const column = data.map(row => row[j]);
            means.push(Utils.mean(column));
        }

        // Center the data
        const centeredData = data.map(row => 
            row.map((val, j) => val - means[j])
        );

        return { centeredData, means };
    },

    /**
     * Standardize the data (Z-score normalization)
     */
    standardize(data, means = null) {
        const n = data.length;
        const p = data[0].length;
        
        // Calculate means if not provided
        if (!means) {
            means = [];
            for (let j = 0; j < p; j++) {
                const column = data.map(row => row[j]);
                means.push(Utils.mean(column));
            }
        }

        // Calculate standard deviations
        const stdDevs = [];
        for (let j = 0; j < p; j++) {
            const column = data.map(row => row[j]);
            stdDevs.push(Utils.std(column));
        }

        // Standardize
        const standardizedData = data.map(row => 
            row.map((val, j) => {
                if (stdDevs[j] === 0) return 0;
                return (val - means[j]) / stdDevs[j];
            })
        );

        return { standardizedData, stdDevs };
    },

    /**
     * Calculate covariance matrix
     */
    calculateCovarianceMatrix(data) {
        const n = data.length;
        const p = data[0].length;
        const covMatrix = [];

        for (let i = 0; i < p; i++) {
            covMatrix[i] = [];
            for (let j = 0; j < p; j++) {
                let sum = 0;
                for (let k = 0; k < n; k++) {
                    sum += data[k][i] * data[k][j];
                }
                covMatrix[i][j] = sum / (n - 1);
            }
        }

        return covMatrix;
    },

    /**
     * Calculate correlation matrix
     */
    calculateCorrelationMatrix(data) {
        const n = data.length;
        const p = data[0].length;
        const corrMatrix = [];

        // Calculate means and std devs
        const means = [];
        const stds = [];
        for (let j = 0; j < p; j++) {
            const column = data.map(row => row[j]);
            means.push(Utils.mean(column));
            stds.push(Utils.std(column));
        }

        for (let i = 0; i < p; i++) {
            corrMatrix[i] = [];
            for (let j = 0; j < p; j++) {
                let sum = 0;
                for (let k = 0; k < n; k++) {
                    sum += (data[k][i] - means[i]) * (data[k][j] - means[j]);
                }
                const cov = sum / (n - 1);
                corrMatrix[i][j] = cov / (stds[i] * stds[j]);
            }
        }

        return corrMatrix;
    },

    /**
     * Eigendecomposition using Jacobi method
     */
    eigenDecomposition(matrix) {
        const n = matrix.length;
        
        // Use math.js for eigendecomposition
        const result = math.eigs(matrix);
        
        // Extract eigenvalues and eigenvectors
        let eigenvalues = result.values.map(v => {
            // Handle complex numbers (take real part)
            if (typeof v === 'object' && 're' in v) {
                return v.re;
            }
            return v;
        });
        
        let eigenvectors = [];
        for (let i = 0; i < n; i++) {
            eigenvectors[i] = [];
            for (let j = 0; j < n; j++) {
                const val = result.eigenvectors[j].vector[i];
                // Handle complex numbers
                if (typeof val === 'object' && 're' in val) {
                    eigenvectors[i][j] = val.re;
                } else {
                    eigenvectors[i][j] = val;
                }
            }
        }

        // Sort by eigenvalues (descending)
        const indices = eigenvalues
            .map((val, idx) => ({ val, idx }))
            .sort((a, b) => b.val - a.val)
            .map(item => item.idx);

        eigenvalues = indices.map(i => eigenvalues[i]);
        eigenvectors = eigenvectors.map(row => indices.map(i => row[i]));

        return { eigenvalues, eigenvectors };
    },

    /**
     * Calculate explained variance
     */
    calculateExplainedVariance(eigenvalues) {
        const total = eigenvalues.reduce((a, b) => a + b, 0);
        
        const individual = eigenvalues.map(ev => (ev / total) * 100);
        
        const cumulative = [];
        let sum = 0;
        individual.forEach(v => {
            sum += v;
            cumulative.push(sum);
        });

        return {
            eigenvalues,
            individual,
            cumulative,
            total
        };
    },

    /**
     * Calculate principal component scores
     */
    calculatePCScores(standardizedData, eigenvectors) {
        const n = standardizedData.length;
        const p = eigenvectors[0].length;
        const scores = [];

        for (let i = 0; i < n; i++) {
            scores[i] = [];
            for (let j = 0; j < p; j++) {
                let sum = 0;
                for (let k = 0; k < p; k++) {
                    sum += standardizedData[i][k] * eigenvectors[k][j];
                }
                scores[i][j] = sum;
            }
        }

        return scores;
    },

    /**
     * Calculate loadings
     */
    calculateLoadings(eigenvectors, eigenvalues) {
        const p = eigenvectors.length;
        const loadings = [];

        for (let i = 0; i < p; i++) {
            loadings[i] = [];
            for (let j = 0; j < p; j++) {
                loadings[i][j] = eigenvectors[i][j] * Math.sqrt(eigenvalues[j]);
            }
        }

        return loadings;
    },

    /**
     * Reconstruct data from selected PCs
     */
    reconstructData(pcScores, eigenvectors, means, stdDevs, numComponents) {
        const n = pcScores.length;
        const p = eigenvectors.length;
        const reconstructed = [];

        for (let i = 0; i < n; i++) {
            reconstructed[i] = [];
            for (let j = 0; j < p; j++) {
                let sum = 0;
                for (let k = 0; k < numComponents; k++) {
                    sum += pcScores[i][k] * eigenvectors[j][k];
                }
                // Reverse standardization
                reconstructed[i][j] = sum * stdDevs[j] + means[j];
            }
        }

        return reconstructed;
    },

    /**
     * Calculate Kaiser criterion (eigenvalue > 1)
     */
    kaiserCriterion(eigenvalues) {
        return eigenvalues.filter(ev => ev > 1).length;
    },

    /**
     * Calculate number of components for 80% variance
     */
    componentsFor80Variance(cumulative) {
        for (let i = 0; i < cumulative.length; i++) {
            if (cumulative[i] >= 80) return i + 1;
        }
        return cumulative.length;
    },

    /**
     * Calculate Feature Importance based on loadings and explained variance
     * This shows how much each original feature contributes to the PCA
     */
    calculateFeatureImportance(loadings, explainedVariance, headers) {
        const p = loadings.length;
        const importance = [];

        for (let j = 0; j < p; j++) {
            let score = 0;
            
            // Weight each loading by the explained variance of that PC
            for (let k = 0; k < p; k++) {
                // Use absolute loading squared * variance explained
                score += Math.pow(Math.abs(loadings[j][k]), 2) * (explainedVariance[k] / 100);
            }
            
            importance.push({
                name: headers[j],
                importance: score * 100, // Convert to percentage
                loadings: loadings[j].map((l, i) => ({
                    pc: `PC${i + 1}`,
                    loading: l,
                    absLoading: Math.abs(l)
                }))
            });
        }

        // Normalize to 100%
        const total = importance.reduce((sum, f) => sum + f.importance, 0);
        importance.forEach(f => {
            f.importance = (f.importance / total) * 100;
        });

        // Sort by importance
        importance.sort((a, b) => b.importance - a.importance);

        // Add rank
        importance.forEach((f, i) => {
            f.rank = i + 1;
        });

        return importance;
    }
};