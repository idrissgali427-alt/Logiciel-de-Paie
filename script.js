document.addEventListener('DOMContentLoaded', () => {
    // --- Global Variables and Constants ---
    const RESPONSABLE_NAME_KEY = 'galibusiness_responsable_name';
    const EMPLOYEES_KEY = 'galibusiness_employees';
    const PRIMES_KEY = 'galibusiness_primes';
    const JOURNAL_PAIE_KEY = 'galibusiness_journal_paie';
    const BULLETIN_PAIE_KEY = 'galibusiness_bulletin_paie';
    const COMPANY_INFO_KEY = 'galibusiness_company_info'; // Key for company info

    let employees = JSON.parse(localStorage.getItem(EMPLOYEES_KEY)) || [];
    let primes = JSON.parse(localStorage.getItem(PRIMES_KEY)) || [];
    let journalPaie = JSON.parse(localStorage.getItem(JOURNAL_PAIE_KEY)) || [];
    let bulletinPaie = JSON.parse(localStorage.getItem(BULLETIN_PAIE_KEY)) || [];
    let companyInfo = JSON.parse(localStorage.getItem(COMPANY_INFO_KEY)) || {}; // Load company info

    const responsableNameInput = document.getElementById('responsable-name');
    responsableNameInput.value = localStorage.getItem(RESPONSABLE_NAME_KEY) || '[Nom du Responsable par Défaut]';
    responsableNameInput.addEventListener('change', (e) => {
        localStorage.setItem(RESPONSABLE_NAME_KEY, e.target.value);
    });

    let currentEditEmployeeId = null;
    let currentEditPrimeId = null;
    let currentEditJournalPaieId = null;
    let currentEditBulletinPaieId = null;

    // Chart instances for Bilan Global
    let masseSalarialeNetGlobalChartInstance;
    let masseSalarialeParTypeChartInstance;

    // Chart instances for Diagrammes
    let sexeRepartitionChartInstance;
    let posteDistributionChartInstance;
    let situationMatrimonialeChartInstance;
    let salaireBaseParTypeChartInstance;

    // --- Helper Functions ---
    function updateDateTime() {
        const datetimeElement = document.getElementById('datetime');
        const now = new Date();
        const options = {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        };
        datetimeElement.textContent = now.toLocaleDateString('fr-FR', options);
    }

    function generateUniqueId(prefix) {
        return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    function getResponsableName() {
        return responsableNameInput.value || 'N/A';
    }

    // --- Navigation Logic ---
    const navLinks = document.querySelectorAll('.nav-link');
    const contentSections = document.querySelectorAll('.content-section');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();

            navLinks.forEach(nav => nav.classList.remove('active-link'));
            link.classList.add('active-link');

            const targetId = link.dataset.target;

            contentSections.forEach(section => {
                if (section.id === targetId) {
                    section.style.display = 'block';
                } else {
                    section.style.display = 'none';
                }
            });

            // Specific refresh actions for each section
            if (targetId === 'employer-section') {
                displayEmployees();
                generateEmployerRapportNumero();
            } else if (targetId === 'prime-section') {
                populatePrimeEmployeeSelect();
                displayPrimes();
                generatePrimeRapportNumero();
            } else if (targetId === 'journal-paie-section') {
                populateJournalPaieEmployeeSelect();
                displayJournalPaie();
                generateJournalPaieRapportNumero();
            } else if (targetId === 'bulletin-paie-section') {
                populateBulletinPaieSelects();
                displayBulletinPaie();
                generateBulletinPaieNumero();
            } else if (targetId === 'company-info-section') {
                displayCompanyInfo(); // Ensure company info is loaded and displayed correctly
            } else if (targetId === 'bilan-section') {
                destroyBilanCharts(); // Clear previous charts
                // No need to generate on display, button click handles it
            } else if (targetId === 'diagrammes-section') {
                drawDiagrams();
            } else if (targetId === 'rapports-section') {
                populateRapportSelect();
                document.getElementById('rapport-content-preview').innerHTML = '';
                document.getElementById('imprimer-rapport').style.display = 'none';
            }
        });
    });

    // --- Employee Section Logic ---
    const employerForm = document.getElementById('employer-form');
    const employerTableBody = document.querySelector('#employer-table tbody');
    const employerDateNaissanceInput = document.getElementById('employer-date-naissance');
    const employerAgeInput = document.getElementById('employer-age');
    const employerRapportNumeroInput = document.getElementById('employer-rapport-numero');

    function generateEmployerRapportNumero() {
        if (!currentEditEmployeeId) {
            const lastNumber = employees.length > 0 ? parseInt(employees[employees.length - 1].rapportNumero.split('-')[1]) : 0;
            employerRapportNumeroInput.value = `EMP-${String(lastNumber + 1).padStart(4, '0')}`;
        }
    }

    employerDateNaissanceInput.addEventListener('change', () => {
        const dob = new Date(employerDateNaissanceInput.value);
        if (dob.toString() !== 'Invalid Date') {
            const today = new Date();
            let age = today.getFullYear() - dob.getFullYear();
            const m = today.getMonth() - dob.getMonth();
            if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
                age--;
            }
            employerAgeInput.value = age;
        } else {
            employerAgeInput.value = '';
        }
    });

    employerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newEmployee = {
            id: currentEditEmployeeId || generateUniqueId('employee'),
            rapportNumero: document.getElementById('employer-rapport-numero').value,
            codeService: document.getElementById('employer-code-service').value,
            nom: document.getElementById('employer-nom').value,
            dateNaissance: document.getElementById('employer-date-naissance').value,
            lieuNaissance: document.getElementById('employer-lieu-naissance').value,
            age: document.getElementById('employer-age').value,
            sexe: document.getElementById('employer-sexe').value,
            situationMatrimoniale: document.getElementById('employer-situation-matrimoniale').value,
            nombreEnfant: parseInt(document.getElementById('employer-nombre-enfant').value),
            adresse: document.getElementById('employer-adresse').value,
            telephone: document.getElementById('employer-telephone').value,
            email: document.getElementById('employer-email').value,
            typeEntreprise: document.getElementById('employer-type-entreprise').value,
            poste: document.getElementById('employer-poste').value,
            pointVente: document.getElementById('employer-point-vente').value,
            salaireBase: parseFloat(document.getElementById('employer-salaire-base').value),
            dateEmbauche: document.getElementById('employer-date-embauche').value,
            photo: null, // Will be updated if a file is selected
            responsable: getResponsableName()
        };

        const photoInput = document.getElementById('employer-photo');
        if (photoInput.files.length > 0) {
            const reader = new FileReader();
            reader.onload = function(event) {
                newEmployee.photo = event.target.result;
                saveEmployee(newEmployee);
            };
            reader.readAsDataURL(photoInput.files[0]);
        } else {
            // If no new photo, retain existing one if editing
            if (currentEditEmployeeId) {
                const existingEmployee = employees.find(emp => emp.id === currentEditEmployeeId);
                if (existingEmployee) {
                    newEmployee.photo = existingEmployee.photo;
                }
            }
            saveEmployee(newEmployee);
        }
    });

    function saveEmployee(newEmployee) {
        if (currentEditEmployeeId) {
            employees = employees.map(emp => emp.id === currentEditEmployeeId ? newEmployee : emp);
            currentEditEmployeeId = null;
        } else {
            employees.push(newEmployee);
        }
        localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(employees));
        employerForm.reset();
        displayEmployees();
        generateEmployerRapportNumero();
        alert('Employé enregistré avec succès!');
    }

    function calculateSeniority(dateEmbauche) {
        const embauche = new Date(dateEmbauche);
        const today = new Date();
        let seniority = today.getFullYear() - embauche.getFullYear();
        const m = today.getMonth() - embauche.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < embauche.getDate())) {
                seniority--;
            }
            return seniority;
        }

    function displayEmployees() {
        employerTableBody.innerHTML = '';
        employees.forEach(employee => {
            const row = employerTableBody.insertRow();
            const seniority = calculateSeniority(employee.dateEmbauche);
            row.innerHTML = `
                <td>${employee.rapportNumero}</td>
                <td>${employee.codeService}</td>
                <td>${employee.nom}</td>
                <td>${employee.dateNaissance} à ${employee.lieuNaissance}</td>
                <td>${employee.age}</td>
                <td>${employee.sexe}</td>
                <td>${employee.situationMatrimoniale}</td>
                <td>${employee.nombreEnfant}</td>
                <td>${employee.adresse}</td>
                <td>${employee.telephone}</td>
                <td>${employee.email}</td>
                <td>${employee.typeEntreprise}</td>
                <td>${employee.poste}</td>
                <td>${employee.pointVente}</td>
                <td>${employee.salaireBase.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</td>
                <td>${employee.dateEmbauche}</td>
                <td>${seniority} ans</td>
                <td>${employee.photo ? `<img src="${employee.photo}" alt="Photo" style="width: 50px; height: 50px; object-fit: cover; border-radius: 5px;">` : 'N/A'}</td>
                <td>${employee.responsable}</td>
                <td class="actions-column">
                    <button onclick="editEmployee('${employee.id}')">Modifier</button>
                    <button class="delete-button" onclick="deleteEmployee('${employee.id}')">Supprimer</button>
                </td>
            `;
        });
    }

    window.editEmployee = (id) => {
        const employee = employees.find(emp => emp.id === id);
        if (employee) {
            currentEditEmployeeId = id;
            document.getElementById('employer-id').value = employee.id;
            document.getElementById('employer-rapport-numero').value = employee.rapportNumero;
            document.getElementById('employer-code-service').value = employee.codeService;
            document.getElementById('employer-nom').value = employee.nom;
            document.getElementById('employer-date-naissance').value = employee.dateNaissance;
            document.getElementById('employer-lieu-naissance').value = employee.lieuNaissance;
            document.getElementById('employer-age').value = employee.age;
            document.getElementById('employer-sexe').value = employee.sexe;
            document.getElementById('employer-situation-matrimoniale').value = employee.situationMatrimoniale;
            document.getElementById('employer-nombre-enfant').value = employee.nombreEnfant;
            document.getElementById('employer-adresse').value = employee.adresse;
            document.getElementById('employer-telephone').value = employee.telephone;
            document.getElementById('employer-email').value = employee.email;
            document.getElementById('employer-type-entreprise').value = employee.typeEntreprise;
            document.getElementById('employer-poste').value = employee.poste;
            document.getElementById('employer-point-vente').value = employee.pointVente;
            document.getElementById('employer-salaire-base').value = employee.salaireBase;
            document.getElementById('employer-date-embauche').value = employee.dateEmbauche;
            // Photo input cannot be pre-filled for security, user has to re-select if needed.
            // But we keep the existing photo data in the 'employee' object for re-saving.
            document.querySelector('#employer-form button[type="submit"]').textContent = 'Mettre à jour Employé';
        }
    };

    window.deleteEmployee = (id) => {
        if (confirm('Êtes-vous sûr de vouloir supprimer cet employé? Cela supprimera également ses primes, journal de paie et bulletins de paie associés.')) {
            employees = employees.filter(emp => emp.id !== id);
            primes = primes.filter(prime => prime.codeService !== id); // Assuming codeService links to employee id
            journalPaie = journalPaie.filter(jp => jp.codeService !== id);
            bulletinPaie = bulletinPaie.filter(bp => bp.codeService !== id);

            localStorage.setItem(EMPLOYEES_KEY, JSON.stringify(employees));
            localStorage.setItem(PRIMES_KEY, JSON.stringify(primes));
            localStorage.setItem(JOURNAL_PAIE_KEY, JSON.stringify(journalPaie));
            localStorage.setItem(BULLETIN_PAIE_KEY, JSON.stringify(bulletinPaie));

            displayEmployees();
            displayPrimes();
            displayJournalPaie();
            displayBulletinPaie();
            alert('Employé et données associées supprimés.');
        }
    };

    // --- Prime Section Logic ---
    const primeForm = document.getElementById('prime-form');
    const primeTableBody = document.querySelector('#prime-table tbody');
    const primeCodeServiceSelect = document.getElementById('prime-code-service');
    const primeNomInput = document.getElementById('prime-nom');
    const primeTypeEntrepriseInput = document.getElementById('prime-type-entreprise');
    const primeAncienneteInput = document.getElementById('prime-anciennete');
    const primeGlobalInput = document.getElementById('prime-global');
    const primeRapportNumeroInput = document.getElementById('prime-rapport-numero');

    function generatePrimeRapportNumero() {
        if (!currentEditPrimeId) {
            const lastNumber = primes.length > 0 ? parseInt(primes[primes.length - 1].rapportNumero.split('-')[1]) : 0;
            primeRapportNumeroInput.value = `PRI-${String(lastNumber + 1).padStart(4, '0')}`;
        }
    }

    function populatePrimeEmployeeSelect() {
        primeCodeServiceSelect.innerHTML = '<option value="">Sélectionner un code</option>';
        employees.forEach(employee => {
            const option = document.createElement('option');
            option.value = employee.id; // Use employee ID as value
            option.textContent = `${employee.codeService} - ${employee.nom}`;
            primeCodeServiceSelect.appendChild(option);
        });
    }

    primeCodeServiceSelect.addEventListener('change', () => {
        const selectedEmployeeId = primeCodeServiceSelect.value;
        const employee = employees.find(emp => emp.id === selectedEmployeeId);
        if (employee) {
            primeNomInput.value = employee.nom;
            primeTypeEntrepriseInput.value = employee.typeEntreprise;
            const seniority = calculateSeniority(employee.dateEmbauche);
            primeAncienneteInput.value = seniority;
            // Calculate global prime (10% of base salary)
            primeGlobalInput.value = (employee.salaireBase * 0.05).toFixed(2);
        } else {
            primeNomInput.value = '';
            primeTypeEntrepriseInput.value = '';
            primeAncienneteInput.value = '';
            primeGlobalInput.value = '0.00';
        }
    });

    primeForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const selectedEmployeeId = document.getElementById('prime-code-service').value;
        const employee = employees.find(emp => emp.id === selectedEmployeeId);

        if (!employee) {
            alert("Veuillez sélectionner un employé valide.");
            return;
        }

        const newPrime = {
            id: currentEditPrimeId || generateUniqueId('prime'),
            rapportNumero: document.getElementById('prime-rapport-numero').value,
            codeService: selectedEmployeeId, // Store employee ID
            nom: employee.nom,
            typeEntreprise: employee.typeEntreprise,
            anciennete: calculateSeniority(employee.dateEmbauche),
            primeGlobal: parseFloat(document.getElementById('prime-global').value),
            responsable: getResponsableName()
        };

        if (currentEditPrimeId) {
            primes = primes.map(p => p.id === currentEditPrimeId ? newPrime : p);
            currentEditPrimeId = null;
        } else {
            primes.push(newPrime);
        }
        localStorage.setItem(PRIMES_KEY, JSON.stringify(primes));
        primeForm.reset();
        primeNomInput.value = ''; // Clear derived fields
        primeTypeEntrepriseInput.value = '';
        primeAncienneteInput.value = '';
        primeGlobalInput.value = '0.00';
        displayPrimes();
        generatePrimeRapportNumero();
        alert('Prime enregistrée avec succès!');
    });

    function displayPrimes() {
        primeTableBody.innerHTML = '';
        primes.forEach(prime => {
            const row = primeTableBody.insertRow();
            row.innerHTML = `
                <td>${prime.rapportNumero}</td>
                <td>${employees.find(emp => emp.id === prime.codeService)?.codeService || 'N/A'}</td>
                <td>${prime.nom}</td>
                <td>${prime.typeEntreprise}</td>
                <td>${prime.anciennete}</td>
                <td>${prime.primeGlobal.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</td>
                <td>${prime.responsable}</td>
                <td class="actions-column">
                    <button onclick="editPrime('${prime.id}')">Modifier</button>
                    <button class="delete-button" onclick="deletePrime('${prime.id}')">Supprimer</button>
                </td>
            `;
        });
    }

    window.editPrime = (id) => {
        const prime = primes.find(p => p.id === id);
        if (prime) {
            currentEditPrimeId = id;
            document.getElementById('prime-id').value = prime.id;
            document.getElementById('prime-rapport-numero').value = prime.rapportNumero;
            document.getElementById('prime-code-service').value = prime.codeService;
            primeNomInput.value = prime.nom;
            primeTypeEntrepriseInput.value = prime.typeEntreprise;
            primeAncienneteInput.value = prime.anciennete;
            primeGlobalInput.value = prime.primeGlobal;
            document.querySelector('#prime-form button[type="submit"]').textContent = 'Mettre à jour Prime';
        }
    };

    window.deletePrime = (id) => {
        if (confirm('Êtes-vous sûr de vouloir supprimer cette prime?')) {
            primes = primes.filter(p => p.id !== id);
            localStorage.setItem(PRIMES_KEY, JSON.stringify(primes));
            displayPrimes();
            alert('Prime supprimée.');
        }
    };

    // --- Journal de Paie Section Logic ---
    const journalPaieForm = document.getElementById('journal-paie-form');
    const journalPaieTableBody = document.querySelector('#journal-paie-table tbody');
    const journalPaieCodeServiceSelect = document.getElementById('journal-paie-code-service');
    const journalPaieNomInput = document.getElementById('journal-paie-nom');
    const journalPaieTypeEntrepriseInput = document.getElementById('journal-paie-type-entreprise');
    const journalPaieSalaireBaseInput = document.getElementById('journal-paie-salaire-base');
    const journalPaieGainPrimeInput = document.getElementById('journal-paie-gain-prime');
    const journalPaieGainHeuresSuppInput = document.getElementById('journal-paie-gain-heures-supp');
    const journalPaieSalaireNetInput = document.getElementById('journal-paie-salaire-net');
    const journalPaieRapportNumeroInput = document.getElementById('journal-paie-rapport-numero');

    function generateJournalPaieRapportNumero() {
        if (!currentEditJournalPaieId) {
            const lastNumber = journalPaie.length > 0 ? parseInt(journalPaie[journalPaie.length - 1].rapportNumero.split('-')[1]) : 0;
            journalPaieRapportNumeroInput.value = `JP-${String(lastNumber + 1).padStart(4, '0')}`;
        }
    }

    function populateJournalPaieEmployeeSelect() {
        journalPaieCodeServiceSelect.innerHTML = '<option value="">Sélectionner un code</option>';
        employees.forEach(employee => {
            const option = document.createElement('option');
            option.value = employee.id; // Use employee ID
            option.textContent = `${employee.codeService} - ${employee.nom}`;
            journalPaieCodeServiceSelect.appendChild(option);
        });
    }

    journalPaieCodeServiceSelect.addEventListener('change', () => {
        const selectedEmployeeId = journalPaieCodeServiceSelect.value;
        const employee = employees.find(emp => emp.id === selectedEmployeeId);
        const employeePrime = primes.find(p => p.codeService === selectedEmployeeId); // Find prime by employee ID

        if (employee) {
            journalPaieNomInput.value = employee.nom;
            journalPaieTypeEntrepriseInput.value = employee.typeEntreprise;
            journalPaieSalaireBaseInput.value = employee.salaireBase;
            journalPaieGainPrimeInput.value = employeePrime ? employeePrime.primeGlobal : 0;
            calculateNetSalary();
        } else {
            journalPaieNomInput.value = '';
            journalPaieTypeEntrepriseInput.value = '';
            journalPaieSalaireBaseInput.value = '0.00';
            journalPaieGainPrimeInput.value = '0.00';
            journalPaieSalaireNetInput.value = '0.00';
        }
    });

    journalPaieGainHeuresSuppInput.addEventListener('input', calculateNetSalary);

    function calculateNetSalary() {
        const salaireBase = parseFloat(journalPaieSalaireBaseInput.value) || 0;
        const gainHeuresSupp = parseFloat(journalPaieGainHeuresSuppInput.value) || 0;
        const gainPrime = parseFloat(journalPaieGainPrimeInput.value) || 0;
        const salaireNet = salaireBase + gainHeuresSupp + gainPrime;
        journalPaieSalaireNetInput.value = salaireNet.toFixed(2);
    }

    journalPaieForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const selectedEmployeeId = document.getElementById('journal-paie-code-service').value;
        const employee = employees.find(emp => emp.id === selectedEmployeeId);

        if (!employee) {
            alert("Veuillez sélectionner un employé valide.");
            return;
        }

        const newJournalPaieEntry = {
            id: currentEditJournalPaieId || generateUniqueId('journal-paie'),
            rapportNumero: document.getElementById('journal-paie-rapport-numero').value,
            codeService: selectedEmployeeId, // Store employee ID
            nom: employee.nom,
            typeEntreprise: employee.typeEntreprise,
            mois: document.getElementById('journal-paie-mois').value,
            annee: parseInt(document.getElementById('journal-paie-annee').value),
            salaireBase: parseFloat(document.getElementById('journal-paie-salaire-base').value),
            gainHeuresSupp: parseFloat(document.getElementById('journal-paie-gain-heures-supp').value),
            gainPrime: parseFloat(document.getElementById('journal-paie-gain-prime').value),
            salaireNet: parseFloat(document.getElementById('journal-paie-salaire-net').value),
            responsable: getResponsableName()
        };

        if (currentEditJournalPaieId) {
            journalPaie = journalPaie.map(jp => jp.id === currentEditJournalPaieId ? newJournalPaieEntry : jp);
            currentEditJournalPaieId = null;
        } else {
            journalPaie.push(newJournalPaieEntry);
        }
        localStorage.setItem(JOURNAL_PAIE_KEY, JSON.stringify(journalPaie));
        journalPaieForm.reset();
        journalPaieNomInput.value = ''; // Clear derived fields
        journalPaieTypeEntrepriseInput.value = '';
        journalPaieSalaireBaseInput.value = '0.00';
        journalPaieGainPrimeInput.value = '0.00';
        journalPaieGainHeuresSuppInput.value = '0.00';
        journalPaieSalaireNetInput.value = '0.00';
        displayJournalPaie();
        generateJournalPaieRapportNumero();
        alert('Journal de Paie enregistré avec succès!');
    });

    function displayJournalPaie() {
        journalPaieTableBody.innerHTML = '';
        journalPaie.forEach(entry => {
            const row = journalPaieTableBody.insertRow();
            row.innerHTML = `
                <td>${entry.rapportNumero}</td>
                <td>${employees.find(emp => emp.id === entry.codeService)?.codeService || 'N/A'}</td>
                <td>${entry.nom}</td>
                <td>${entry.typeEntreprise}</td>
                <td>${entry.mois}</td>
                <td>${entry.annee}</td>
                <td>${entry.salaireBase.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</td>
                <td>${entry.gainHeuresSupp.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</td>
                <td>${entry.gainPrime.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</td>
                <td>${entry.salaireNet.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</td>
                <td>${entry.responsable}</td>
                <td class="actions-column">
                    <button onclick="editJournalPaie('${entry.id}')">Modifier</button>
                    <button class="delete-button" onclick="deleteJournalPaie('${entry.id}')">Supprimer</button>
                </td>
            `;
        });
    }

    window.editJournalPaie = (id) => {
        const entry = journalPaie.find(jp => jp.id === id);
        if (entry) {
            currentEditJournalPaieId = id;
            document.getElementById('journal-paie-id').value = entry.id;
            document.getElementById('journal-paie-rapport-numero').value = entry.rapportNumero;
            document.getElementById('journal-paie-code-service').value = entry.codeService;
            document.getElementById('journal-paie-mois').value = entry.mois;
            document.getElementById('journal-paie-annee').value = entry.annee;
            journalPaieNomInput.value = entry.nom;
            journalPaieTypeEntrepriseInput.value = entry.typeEntreprise;
            journalPaieSalaireBaseInput.value = entry.salaireBase;
            journalPaieGainHeuresSuppInput.value = entry.gainHeuresSupp;
            journalPaieGainPrimeInput.value = entry.gainPrime;
            journalPaieSalaireNetInput.value = entry.salaireNet;
            document.querySelector('#journal-paie-form button[type="submit"]').textContent = 'Mettre à jour Journal de Paie';
        }
    };

    window.deleteJournalPaie = (id) => {
        if (confirm('Êtes-vous sûr de vouloir supprimer cette entrée du journal de paie?')) {
            journalPaie = journalPaie.filter(jp => jp.id !== id);
            localStorage.setItem(JOURNAL_PAIE_KEY, JSON.stringify(journalPaie));
            displayJournalPaie();
            alert('Entrée du journal de paie supprimée.');
        }
    };

    // --- Bulletin de Paie Section Logic ---
    const bulletinPaieForm = document.getElementById('bulletin-paie-form');
    const bulletinPaieTableBody = document.querySelector('#bulletin-paie-table tbody');
    const bulletinPaieNumeroInput = document.getElementById('bulletin-paie-numero');
    const bulletinPaieCodeServiceSelect = document.getElementById('bulletin-paie-code-service');
    const bulletinPaieMoisSelect = document.getElementById('bulletin-paie-mois');
    const bulletinPaieAnneeInput = document.getElementById('bulletin-paie-annee');
    const bulletinPaieNomInput = document.getElementById('bulletin-paie-nom');
    const bulletinPaieSexeInput = document.getElementById('bulletin-paie-sexe');
    const bulletinPaiePosteInput = document.getElementById('bulletin-paie-poste');
    const bulletinPaiePointVenteInput = document.getElementById('bulletin-paie-point-vente');
    const bulletinPaieGainPrimeInput = document.getElementById('bulletin-paie-gain-prime');
    const bulletinPaieGainHeuresSuppInput = document.getElementById('bulletin-paie-gain-heures-supp');
    const bulletinPaieSalaireBaseInput = document.getElementById('bulletin-paie-salaire-base');
    const bulletinPaieSalaireNetInput = document.getElementById('bulletin-paie-salaire-net');
    const bulletinPaiePhotoInput = document.getElementById('bulletin-paie-photo');
    const bulletinPaiePhotoPreview = document.getElementById('bulletin-paie-photo-preview');
    const genererBulletinBtn = document.getElementById('generer-bulletin');
    const imprimerBulletinBtn = document.getElementById('imprimer-bulletin');

    function generateBulletinPaieNumero() {
        if (!currentEditBulletinPaieId) {
            const lastNumber = bulletinPaie.length > 0 ? parseInt(bulletinPaie[bulletinPaie.length - 1].numero.split('-')[1]) : 0;
            bulletinPaieNumeroInput.value = `BP-${String(lastNumber + 1).padStart(4, '0')}`;
        }
    }

    function populateBulletinPaieSelects() {
        bulletinPaieCodeServiceSelect.innerHTML = '<option value="">Sélectionner un code</option>';
        journalPaie.forEach(entry => {
            const employee = employees.find(emp => emp.id === entry.codeService);
            if (employee) {
                const option = document.createElement('option');
                // Combine employee ID, month, and year for a unique value to easily find journal entry
                option.value = `${employee.id}|${entry.mois}|${entry.annee}`;
                option.textContent = `${employee.codeService} - ${employee.nom} (${entry.mois} ${entry.annee})`;
                bulletinPaieCodeServiceSelect.appendChild(option);
            }
        });
    }

    bulletinPaieCodeServiceSelect.addEventListener('change', fillBulletinPaieFormFromJournal);
    bulletinPaieMoisSelect.addEventListener('change', fillBulletinPaieFormFromJournal);
    bulletinPaieAnneeInput.addEventListener('change', fillBulletinPaieFormFromJournal);

    function fillBulletinPaieFormFromJournal() {
        const selectedValue = bulletinPaieCodeServiceSelect.value;
        const selectedMois = bulletinPaieMoisSelect.value;
        const selectedAnnee = parseInt(bulletinPaieAnneeInput.value);

        if (!selectedValue || !selectedMois || !selectedAnnee) {
            clearBulletinPaieForm();
            return;
        }

        const [employeeIdFromSelect] = selectedValue.split('|');
        const journalEntry = journalPaie.find(jp =>
            jp.codeService === employeeIdFromSelect &&
            jp.mois === selectedMois &&
            jp.annee === selectedAnnee
        );

        if (journalEntry) {
            const employee = employees.find(emp => emp.id === journalEntry.codeService);
            if (employee) {
                bulletinPaieNomInput.value = employee.nom;
                bulletinPaieSexeInput.value = employee.sexe;
                bulletinPaiePosteInput.value = employee.poste;
                bulletinPaiePointVenteInput.value = employee.pointVente;
                bulletinPaieGainPrimeInput.value = journalEntry.gainPrime;
                bulletinPaieGainHeuresSuppInput.value = journalEntry.gainHeuresSupp;
                bulletinPaieSalaireBaseInput.value = journalEntry.salaireBase;
                bulletinPaieSalaireNetInput.value = journalEntry.salaireNet;

                if (employee.photo) {
                    bulletinPaiePhotoPreview.src = employee.photo;
                    bulletinPaiePhotoPreview.style.display = 'block';
                } else {
                    bulletinPaiePhotoPreview.style.display = 'none';
                    bulletinPaiePhotoPreview.src = '#';
                }
            }
        } else {
            clearBulletinPaieForm();
        }
    }

    function clearBulletinPaieForm() {
        bulletinPaieNomInput.value = '';
        bulletinPaieSexeInput.value = '';
        bulletinPaiePosteInput.value = '';
        bulletinPaiePointVenteInput.value = '';
        bulletinPaieGainPrimeInput.value = '0.00';
        bulletinPaieGainHeuresSuppInput.value = '0.00';
        bulletinPaieSalaireBaseInput.value = '0.00';
        bulletinPaieSalaireNetInput.value = '0.00';
        bulletinPaiePhotoPreview.style.display = 'none';
        bulletinPaiePhotoPreview.src = '#';
    }


    genererBulletinBtn.addEventListener('click', () => {
        const selectedValue = bulletinPaieCodeServiceSelect.value;
        const selectedMois = bulletinPaieMoisSelect.value;
        const selectedAnnee = parseInt(bulletinPaieAnneeInput.value);

        if (!selectedValue || !selectedMois || !selectedAnnee) {
            alert("Veuillez sélectionner un employé, un mois et une année pour générer le bulletin.");
            return;
        }

        const [employeeIdFromSelect] = selectedValue.split('|');
        const journalEntry = journalPaie.find(jp =>
            jp.codeService === employeeIdFromSelect &&
            jp.mois === selectedMois &&
            jp.annee === selectedAnnee
        );

        if (!journalEntry) {
            alert("Aucune entrée de journal de paie trouvée pour cet employé, ce mois et cette année.");
            return;
        }

        const employee = employees.find(emp => emp.id === journalEntry.codeService);
        if (!employee) {
            alert("Les informations de l'employé sont introuvables.");
            return;
        }

        const newBulletinPaie = {
            id: currentEditBulletinPaieId || generateUniqueId('bulletin'),
            numero: bulletinPaieNumeroInput.value,
            codeService: employee.id, // Store employee ID
            mois: selectedMois,
            annee: selectedAnnee,
            nom: employee.nom,
            sexe: employee.sexe,
            poste: employee.poste,
            pointVente: employee.pointVente,
            gainPrime: journalEntry.gainPrime,
            gainHeuresSupp: journalEntry.gainHeuresSupp,
            salaireBase: journalEntry.salaireBase,
            salaireNet: journalEntry.salaireNet,
            photo: employee.photo, // Link to employee's photo
            responsable: getResponsableName()
        };

        if (currentEditBulletinPaieId) {
            bulletinPaie = bulletinPaie.map(bp => bp.id === currentEditBulletinPaieId ? newBulletinPaie : bp);
            currentEditBulletinPaieId = null;
        } else {
            bulletinPaie.push(newBulletinPaie);
        }
        localStorage.setItem(BULLETIN_PAIE_KEY, JSON.stringify(bulletinPaie));
        imprimerBulletinBtn.style.display = 'inline-block';
        displayBulletinPaie();
        generateBulletinPaieNumero();
        alert('Bulletin de paie généré avec succès!');
    });

    imprimerBulletinBtn.addEventListener('click', () => {
        const selectedValue = bulletinPaieCodeServiceSelect.value;
        const selectedMois = bulletinPaieMoisSelect.value;
        const selectedAnnee = parseInt(bulletinPaieAnneeInput.value);

        const [employeeIdFromSelect] = selectedValue.split('|');
        const bulletinToPrint = bulletinPaie.find(bp =>
            bp.codeService === employeeIdFromSelect &&
            bp.mois === selectedMois &&
            bp.annee === selectedAnnee
        );

        if (bulletinToPrint) {
            printBulletin(bulletinToPrint);
        } else {
            alert("Aucun bulletin de paie à imprimer. Veuillez en générer un d'abord.");
        }
    });

    function printBulletin(bulletin) {
        let printContent = `
            <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ccc; max-width: 800px; margin: 20px auto; box-shadow: 0 0 10px rgba(0,0,0,0.1);">
                <div style="text-align: center; margin-bottom: 20px;">
                    <h2>Bulletin de Paie - GalibusinessImmobilier</h2>
                    <p><strong>Période:</strong> ${bulletin.mois} ${bulletin.annee}</p>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px;">
                    <div>
                        <p><strong>Numéro de Bulletin:</strong> ${bulletin.numero}</p>
                        <p><strong>Nom & Prénoms:</strong> ${bulletin.nom}</p>
                        <p><strong>Code de Service:</strong> ${employees.find(emp => emp.id === bulletin.codeService)?.codeService || 'N/A'}</p>
                        <p><strong>Sexe:</strong> ${bulletin.sexe}</p>
                        <p><strong>Poste:</strong> ${bulletin.poste}</p>
                        <p><strong>Point de Vente:</strong> ${bulletin.pointVente}</p>
                    </div>
                    ${bulletin.photo ? `<div style="text-align: right;"><img src="${bulletin.photo}" alt="Photo de l'employé" style="width: 100px; height: 100px; object-fit: cover; border-radius: 5px;"></div>` : ''}
                </div>
                <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
                    <thead>
                        <tr>
                            <th style="border: 1px solid #ccc; padding: 8px; background-color: #f2f2f2;">Désignation</th>
                            <th style="border: 1px solid #ccc; padding: 8px; background-color: #f2f2f2; text-align: right;">Montant (XOF)</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td style="border: 1px solid #ccc; padding: 8px;">Salaire de Base</td>
                            <td style="border: 1px solid #ccc; padding: 8px; text-align: right;">${bulletin.salaireBase.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        </tr>
                        <tr>
                            <td style="border: 1px solid #ccc; padding: 8px;">Gain Heures Supplémentaires</td>
                            <td style="border: 1px solid #ccc; padding: 8px; text-align: right;">${bulletin.gainHeuresSupp.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        </tr>
                        <tr>
                            <td style="border: 1px solid #ccc; padding: 8px;">Gain Prime</td>
                            <td style="border: 1px solid #ccc; padding: 8px; text-align: right;">${bulletin.gainPrime.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        </tr>
                        <tr>
                            <td style="border: 1px solid #ccc; padding: 8px; font-weight: bold;">Salaire Net à Payer</td>
                            <td style="border: 1px solid #ccc; padding: 8px; font-weight: bold; text-align: right;">${bulletin.salaireNet.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        </tr>
                    </tbody>
                </table>
                <div style="text-align: right; margin-top: 30px;">
                    <p>Fait à Brazzaville, le ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    <p>Le Responsable</p>
                    <p><strong>${bulletin.responsable}</strong></p>
                </div>
            </div>
        `;

        const printWindow = window.open('', '', 'height=600,width=800');
        printWindow.document.write('<html><head><title>Bulletin de Paie</title>');
        printWindow.document.write('</head><body>');
        printWindow.document.write(printContent);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        printWindow.print();
    }


    function displayBulletinPaie() {
        bulletinPaieTableBody.innerHTML = '';
        bulletinPaie.forEach(bulletin => {
            const row = bulletinPaieTableBody.insertRow();
            row.innerHTML = `
                <td>${bulletin.numero}</td>
                <td>${bulletin.mois}</td>
                <td>${bulletin.annee}</td>
                <td>${employees.find(emp => emp.id === bulletin.codeService)?.codeService || 'N/A'}</td>
                <td>${bulletin.nom}</td>
                <td>${bulletin.sexe}</td>
                <td>${bulletin.pointVente}</td>
                <td>${bulletin.poste}</td>
                <td>${bulletin.gainPrime.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</td>
                <td>${bulletin.gainHeuresSupp.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</td>
                <td>${bulletin.salaireBase.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</td>
                <td>${bulletin.salaireNet.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</td>
                <td>${bulletin.photo ? `<img src="${bulletin.photo}" alt="Photo" style="width: 50px; height: 50px; object-fit: cover; border-radius: 5px;">` : 'N/A'}</td>
                <td>${bulletin.responsable}</td>
                <td class="actions-column">
                    <button onclick="editBulletinPaie('${bulletin.id}')">Modifier</button>
                    <button class="delete-button" onclick="deleteBulletinPaie('${bulletin.id}')">Supprimer</button>
                    <button onclick="printBulletinById('${bulletin.id}')">Imprimer</button>
                </td>
            `;
        });
    }

    window.editBulletinPaie = (id) => {
        const bulletin = bulletinPaie.find(bp => bp.id === id);
        if (bulletin) {
            currentEditBulletinPaieId = id;
            document.getElementById('bulletin-paie-id').value = bulletin.id;
            bulletinPaieNumeroInput.value = bulletin.numero;
            bulletinPaieCodeServiceSelect.value = `${bulletin.codeService}|${bulletin.mois}|${bulletin.annee}`; // Set combined value
            bulletinPaieMoisSelect.value = bulletin.mois;
            bulletinPaieAnneeInput.value = bulletin.annee;
            bulletinPaieNomInput.value = bulletin.nom;
            bulletinPaieSexeInput.value = bulletin.sexe;
            bulletinPaiePosteInput.value = bulletin.poste;
            bulletinPaiePointVenteInput.value = bulletin.pointVente;
            bulletinPaieGainPrimeInput.value = bulletin.gainPrime;
            bulletinPaieGainHeuresSuppInput.value = bulletin.gainHeuresSupp;
            bulletinPaieSalaireBaseInput.value = bulletin.salaireBase;
            bulletinPaieSalaireNetInput.value = bulletin.salaireNet;

            if (bulletin.photo) {
                bulletinPaiePhotoPreview.src = bulletin.photo;
                bulletinPaiePhotoPreview.style.display = 'block';
            } else {
                bulletinPaiePhotoPreview.style.display = 'none';
                bulletinPaiePhotoPreview.src = '#';
            }
            genererBulletinBtn.textContent = 'Mettre à jour Bulletin de Paie';
            imprimerBulletinBtn.style.display = 'inline-block';
        }
    };

    window.deleteBulletinPaie = (id) => {
        if (confirm('Êtes-vous sûr de vouloir supprimer ce bulletin de paie?')) {
            bulletinPaie = bulletinPaie.filter(bp => bp.id !== id);
            localStorage.setItem(BULLETIN_PAIE_KEY, JSON.stringify(bulletinPaie));
            displayBulletinPaie();
            alert('Bulletin de paie supprimé.');
        }
    };

    window.printBulletinById = (id) => {
        const bulletin = bulletinPaie.find(bp => bp.id === id);
        if (bulletin) {
            printBulletin(bulletin);
        } else {
            alert("Bulletin de paie introuvable pour l'impression.");
        }
    };

    // --- Company Info Section Logic ---
    const companyInfoForm = document.getElementById('company-info-form');
    const displayCompanyEmail = document.getElementById('display-company-email');
    const displayCompanyTelephone = document.getElementById('display-company-telephone');
    const displayCompanyAdresse = document.getElementById('display-company-adresse');
    const displayCompanyTypeEntreprise = document.getElementById('display-company-type-entreprise');
    const displayCompanyDateDebutCongeStandard = document.getElementById('display-company-date-debut-conge-standard');
    const displayCompanyDateFinCongeStandard = document.getElementById('display-company-date-fin-conge-standard');
    const editCompanyInfoBtn = document.getElementById('edit-company-info');

    const companyEmailInput = document.getElementById('company-email');
    const companyTelephoneInput = document.getElementById('company-telephone');
    const companyAdresseInput = document.getElementById('company-adresse');
    const companyTypeEntrepriseInput = document.getElementById('company-type-entreprise');
    const companyDateDebutCongeStandardInput = document.getElementById('company-date-debut-conge-standard');
    const companyDateFinCongeStandardInput = document.getElementById('company-date-fin-conge-standard');

    function displayCompanyInfo() {
        // Load company info from localStorage
        companyInfo = JSON.parse(localStorage.getItem(COMPANY_INFO_KEY)) || {};

        if (companyInfo && Object.keys(companyInfo).length > 0) {
            displayCompanyEmail.textContent = companyInfo.email || 'N/A';
            displayCompanyTelephone.textContent = companyInfo.telephone || 'N/A';
            displayCompanyAdresse.textContent = companyInfo.adresse || 'N/A';
            displayCompanyTypeEntreprise.textContent = companyInfo.typeEntreprise || 'N/A';
            displayCompanyDateDebutCongeStandard.textContent = companyInfo.dateDebutCongeStandard || 'N/A';
            displayCompanyDateFinCongeStandard.textContent = companyInfo.dateFinCongeStandard || 'N/A';

            // Fill form for editing
            companyEmailInput.value = companyInfo.email || '';
            companyTelephoneInput.value = companyInfo.telephone || '';
            companyAdresseInput.value = companyInfo.adresse || '';
            companyTypeEntrepriseInput.value = companyInfo.typeEntreprise || '';
            companyDateDebutCongeStandardInput.value = companyInfo.dateDebutCongeStandard || '';
            companyDateFinCongeStandardInput.value = companyInfo.dateFinCongeStandard || '';

            // Make form readonly initially
            setCompanyFormReadonly(true);
            editCompanyInfoBtn.textContent = 'Modifier';
        } else {
            // If no data, allow editing and prompt user to fill
            setCompanyFormReadonly(false);
            editCompanyInfoBtn.textContent = 'Enregistrer';
            clearCompanyInfoDisplay(); // Clear display if no data
            alert("Veuillez remplir les informations de l'entreprise pour la première fois.");
        }
    }

    function clearCompanyInfoDisplay() {
        displayCompanyEmail.textContent = 'N/A';
        displayCompanyTelephone.textContent = 'N/A';
        displayCompanyAdresse.textContent = 'N/A';
        displayCompanyTypeEntreprise.textContent = 'N/A';
        displayCompanyDateDebutCongeStandard.textContent = 'N/A';
        displayCompanyDateFinCongeStandard.textContent = 'N/A';
    }


    function setCompanyFormReadonly(isReadonly) {
        companyEmailInput.readOnly = isReadonly;
        companyTelephoneInput.readOnly = isReadonly;
        companyAdresseInput.readOnly = isReadonly;
        companyTypeEntrepriseInput.readOnly = isReadonly;
        companyDateDebutCongeStandardInput.readOnly = isReadonly;
        // companyDateFinCongeStandardInput is always readonly as it's calculated
    }

    editCompanyInfoBtn.addEventListener('click', () => {
        if (editCompanyInfoBtn.textContent === 'Modifier') {
            setCompanyFormReadonly(false);
            editCompanyInfoBtn.textContent = 'Enregistrer';
        } else {
            // Save logic
            companyInfo = {
                email: companyEmailInput.value,
                telephone: companyTelephoneInput.value,
                adresse: companyAdresseInput.value,
                typeEntreprise: companyTypeEntrepriseInput.value,
                dateDebutCongeStandard: companyDateDebutCongeStandardInput.value,
                dateFinCongeStandard: companyDateFinCongeStandardInput.value // Stored as calculated
            };
            localStorage.setItem(COMPANY_INFO_KEY, JSON.stringify(companyInfo)); // Save to localStorage
            displayCompanyInfo(); // Refresh display and make readonly
            alert('Informations de l\'entreprise enregistrées avec succès!');
        }
    });

    companyDateDebutCongeStandardInput.addEventListener('change', () => {
        const startDate = new Date(companyDateDebutCongeStandardInput.value);
        if (startDate.toString() !== 'Invalid Date') {
            const endDate = new Date(startDate);
            endDate.setDate(endDate.getDate() + 29); // 30 days total (start date + 29 days)
            companyDateFinCongeStandardInput.value = endDate.toISOString().split('T')[0];
        } else {
            companyDateFinCongeStandardInput.value = '';
        }
    });


    // --- Bilan Global Section Logic ---
    const bilanMoisSelect = document.getElementById('bilan-mois');
    const bilanAnneeInput = document.getElementById('bilan-annee');
    const bilanTypeEntrepriseSelect = document.getElementById('bilan-type-entreprise');
    const genererBilanBtn = document.getElementById('generer-bilan');
    const totalMasseSalarialeBruteSpan = document.getElementById('total-masse-salariale-brute');
    const totalGainsPrimesSpan = document.getElementById('total-gains-primes');
    const totalHeuresSuppSpan = document.getElementById('total-heures-supp');
    const totalMasseSalarialeNetteSpan = document.getElementById('total-masse-salariale-nette');
    const masseSalarialeParTypeSpan = document.getElementById('masse-salariale-par-type');

    function destroyBilanCharts() {
        if (masseSalarialeNetGlobalChartInstance) {
            masseSalarialeNetGlobalChartInstance.destroy();
        }
        if (masseSalarialeParTypeChartInstance) {
            masseSalarialeParTypeChartInstance.destroy();
        }
    }

    genererBilanBtn.addEventListener('click', () => {
        destroyBilanCharts(); // Destroy existing charts before drawing new ones
        generateBilan();
    });

    function generateBilan() {
        const selectedMois = bilanMoisSelect.value;
        const selectedAnnee = parseInt(bilanAnneeInput.value);
        const selectedTypeEntreprise = bilanTypeEntrepriseSelect.value;

        let filteredJournal = journalPaie.filter(entry => {
            const matchesMonth = !selectedMois || entry.mois === selectedMois;
            const matchesYear = !selectedAnnee || entry.annee === selectedAnnee;
            return matchesMonth && matchesYear;
        });

        let totalMasseSalarialeBrute = 0;
        let totalGainsPrimes = 0;
        let totalHeuresSupp = 0;
        let totalMasseSalarialeNette = 0;
        const masseSalarialeParType = {};

        filteredJournal.forEach(entry => {
            totalMasseSalarialeBrute += entry.salaireBase;
            totalGainsPrimes += entry.gainPrime;
            totalHeuresSupp += entry.gainHeuresSupp;
            totalMasseSalarialeNette += entry.salaireNet;

            if (entry.typeEntreprise) {
                if (!masseSalarialeParType[entry.typeEntreprise]) {
                    masseSalarialeParType[entry.typeEntreprise] = 0;
                }
                masseSalarialeParType[entry.typeEntreprise] += entry.salaireNet;
            }
        });

        totalMasseSalarialeBruteSpan.textContent = totalMasseSalarialeBrute.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' });
        totalGainsPrimesSpan.textContent = totalGainsPrimes.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' });
        totalHeuresSuppSpan.textContent = totalHeuresSupp.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' });
        totalMasseSalarialeNetteSpan.textContent = totalMasseSalarialeNette.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' });

        if (selectedTypeEntreprise) {
            const specificTypeMasse = masseSalarialeParType[selectedTypeEntreprise] || 0;
            masseSalarialeParTypeSpan.textContent = specificTypeMasse.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' });
        } else {
            masseSalarialeParTypeSpan.textContent = 'N/A (Sélectionnez un type d\'entreprise)';
        }

        drawBilanCharts(totalMasseSalarialeNette, masseSalarialeParType);
    }

    function drawBilanCharts(totalNetSalary, salaryByType) {
        const ctxGlobal = document.getElementById('masseSalarialeNetGlobalChart').getContext('2d');
        masseSalarialeNetGlobalChartInstance = new Chart(ctxGlobal, {
            type: 'bar',
            data: {
                labels: ['Masse Salariale Nette Globale'],
                datasets: [{
                    label: 'Montant (XOF)',
                    data: [totalNetSalary],
                    backgroundColor: ['rgba(26, 188, 156, 0.7)'],
                    borderColor: ['rgba(26, 188, 156, 1)'],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Montant (XOF)'
                        }
                    }
                },
                plugins: {
                    title: {
                        display: true,
                        text: 'Masse Salariale Nette Globale',
                        font: { size: 16 }
                    }
                }
            }
        });

        const ctxType = document.getElementById('masseSalarialeParTypeChart').getContext('2d');
        const labels = Object.keys(salaryByType);
        const data = Object.values(salaryByType);
        masseSalarialeParTypeChartInstance = new Chart(ctxType, {
            type: 'pie',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Masse Salariale (XOF)',
                    data: data,
                    backgroundColor: [
                        'rgba(52, 152, 219, 0.7)',
                        'rgba(230, 126, 34, 0.7)',
                        'rgba(155, 89, 182, 0.7)',
                        'rgba(46, 204, 113, 0.7)',
                        'rgba(241, 196, 15, 0.7)',
                        'rgba(192, 57, 43, 0.7)'
                    ],
                    borderColor: [
                        'rgba(52, 152, 219, 1)',
                        'rgba(230, 126, 34, 1)',
                        'rgba(155, 89, 182, 1)',
                        'rgba(46, 204, 113, 1)',
                        'rgba(241, 196, 15, 1)',
                        'rgba(192, 57, 43, 1)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: 'Masse Salariale par Type d\'Entreprise',
                        font: { size: 16 }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                let label = context.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                label += context.raw.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' });
                                return label;
                            }
                        }
                    }
                }
            }
        });
    }


    // --- Diagrammes Section Logic ---
    function destroyDiagramCharts() {
        if (sexeRepartitionChartInstance) sexeRepartitionChartInstance.destroy();
        if (posteDistributionChartInstance) posteDistributionChartInstance.destroy();
        if (situationMatrimonialeChartInstance) situationMatrimonialeChartInstance.destroy();
        if (salaireBaseParTypeChartInstance) salaireBaseParTypeChartInstance.destroy();
    }

    function drawDiagrams() {
        destroyDiagramCharts(); // Destroy previous charts

        // Sexe Repartition Chart
        const sexeData = employees.reduce((acc, emp) => {
            acc[emp.sexe] = (acc[emp.sexe] || 0) + 1;
            return acc;
        }, {});
        const ctxSexe = document.getElementById('sexeRepartitionChart').getContext('2d');
        sexeRepartitionChartInstance = new Chart(ctxSexe, {
            type: 'pie',
            data: {
                labels: Object.keys(sexeData),
                datasets: [{
                    data: Object.values(sexeData),
                    backgroundColor: ['#3498db', '#e74c3c', '#95a5a6'],
                }]
            },
            options: { responsive: true, plugins: { title: { display: true, text: 'Répartition des Sexes' } } }
        });

        // Poste Distribution Chart
        const posteData = employees.reduce((acc, emp) => {
            acc[emp.poste] = (acc[emp.poste] || 0) + 1;
            return acc;
        }, {});
        const ctxPoste = document.getElementById('posteDistributionChart').getContext('2d');
        posteDistributionChartInstance = new Chart(ctxPoste, {
            type: 'bar',
            data: {
                labels: Object.keys(posteData),
                datasets: [{
                    label: 'Nombre d\'Employés',
                    data: Object.values(posteData),
                    backgroundColor: '#2ecc71',
                }]
            },
            options: { responsive: true, plugins: { title: { display: true, text: 'Distribution des Postes' } } }
        });

        // Situation Matrimoniale Chart
        const situationData = employees.reduce((acc, emp) => {
            acc[emp.situationMatrimoniale] = (acc[emp.situationMatrimoniale] || 0) + 1;
            return acc;
        }, {});
        const ctxSituation = document.getElementById('situationMatrimonialeChart').getContext('2d');
        situationMatrimonialeChartInstance = new Chart(ctxSituation, {
            type: 'doughnut',
            data: {
                labels: Object.keys(situationData),
                datasets: [{
                    data: Object.values(situationData),
                    backgroundColor: ['#f1c40f', '#9b59b6', '#34495e', '#e67e22'],
                }]
            },
            options: { responsive: true, plugins: { title: { display: true, text: 'Répartition par Situation Matrimoniale' } } }
        });

        // Salaire de Base par Type d'Entreprise Chart
        const salaireTypeData = employees.reduce((acc, emp) => {
            if (!acc[emp.typeEntreprise]) {
                acc[emp.typeEntreprise] = { total: 0, count: 0 };
            }
            acc[emp.typeEntreprise].total += emp.salaireBase;
            acc[emp.typeEntreprise].count++;
            return acc;
        }, {});

        const avgSalaireTypeLabels = Object.keys(salaireTypeData);
        const avgSalaireTypeValues = avgSalaireTypeLabels.map(type =>
            (salaireTypeData[type].total / salaireTypeData[type].count).toFixed(2)
        );

        const ctxSalaireType = document.getElementById('salaireBaseParTypeChart').getContext('2d');
        salaireBaseParTypeChartInstance = new Chart(ctxSalaireType, {
            type: 'bar',
            data: {
                labels: avgSalaireTypeLabels,
                datasets: [{
                    label: 'Salaire de Base Moyen (XOF)',
                    data: avgSalaireTypeValues,
                    backgroundColor: 'rgba(26, 188, 156, 0.8)',
                    borderColor: 'rgba(26, 188, 156, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: 'Montant (XOF)' }
                    }
                },
                plugins: {
                    title: { display: true, text: 'Salaire de Base Moyen par Type d\'Entreprise' }
                }
            }
        });
    }

    // --- Rapports Section Logic ---
    const rapportNumeroSelect = document.getElementById('rapport-numero-select');
    const afficherRapportBtn = document.getElementById('afficher-rapport');
    const imprimerRapportBtn = document.getElementById('imprimer-rapport');
    const rapportContentPreview = document.getElementById('rapport-content-preview');

    function populateRapportSelect() {
        rapportNumeroSelect.innerHTML = '<option value="">Sélectionner un numéro de rapport</option>';
        // Combine employees, primes, and journalPaie for report selection
        const allReports = [
            ...employees.map(e => ({ id: e.id, numero: e.rapportNumero, type: 'Employé' })),
            ...primes.map(p => ({ id: p.id, numero: p.rapportNumero, type: 'Prime' })),
            ...journalPaie.map(jp => ({ id: jp.id, numero: jp.rapportNumero, type: 'Journal de Paie' })),
            ...bulletinPaie.map(bp => ({ id: bp.id, numero: bp.numero, type: 'Bulletin de Paie' }))
        ];

        allReports.forEach(report => {
            const option = document.createElement('option');
            option.value = `${report.id}|${report.type}`; // Store ID and Type for retrieval
            option.textContent = `${report.numero} (${report.type})`;
            rapportNumeroSelect.appendChild(option);
        });
    }

    afficherRapportBtn.addEventListener('click', () => {
        const selectedValue = rapportNumeroSelect.value;
        if (!selectedValue) {
            rapportContentPreview.innerHTML = '<p style="color: red;">Veuillez sélectionner un rapport à afficher.</p>';
            imprimerRapportBtn.style.display = 'none';
            return;
        }

        const [id, type] = selectedValue.split('|');
        let reportData;
        let htmlContent = '';

        if (type === 'Employé') {
            reportData = employees.find(e => e.id === id);
            if (reportData) {
                htmlContent = generateEmployeeReportHtml(reportData);
            }
        } else if (type === 'Prime') {
            reportData = primes.find(p => p.id === id);
            if (reportData) {
                htmlContent = generatePrimeReportHtml(reportData);
            }
        } else if (type === 'Journal de Paie') {
            reportData = journalPaie.find(jp => jp.id === id);
            if (reportData) {
                htmlContent = generateJournalPaieReportHtml(reportData);
            }
        } else if (type === 'Bulletin de Paie') {
            reportData = bulletinPaie.find(bp => bp.id === id);
            if (reportData) {
                htmlContent = generateBulletinPaieReportHtml(reportData);
            }
        }

        if (htmlContent) {
            rapportContentPreview.innerHTML = htmlContent;
            imprimerRapportBtn.style.display = 'inline-block';
        } else {
            rapportContentPreview.innerHTML = '<p style="color: red;">Données du rapport introuvables.</p>';
            imprimerRapportBtn.style.display = 'none';
        }
    });

    imprimerRapportBtn.addEventListener('click', () => {
        const printContent = rapportContentPreview.innerHTML;
        if (printContent) {
            const printWindow = window.open('', '', 'height=600,width=800');
            printWindow.document.write('<html><head><title>Rapport de Paie</title>');
            printWindow.document.write('<style>');
            printWindow.document.write(`
                body { font-family: Arial, sans-serif; margin: 20px; }
                h2, h3, h4 { color: #2c3e50; }
                table { width: 100%; border-collapse: collapse; margin-top: 15px; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background-color: #f2f2f2; }
                .report-section { margin-bottom: 25px; padding: 15px; border: 1px solid #eee; border-radius: 5px; }
                .report-header { text-align: center; margin-bottom: 20px; }
                .report-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
                .report-info-grid p { margin: 5px 0; }
                .photo-container { text-align: right; }
                .photo-container img { max-width: 100px; max-height: 100px; border-radius: 5px; }
            `);
            printWindow.document.write('</style>');
            printWindow.document.write('</head><body>');
            printWindow.document.write(printContent);
            printWindow.document.write('</body></html>');
            printWindow.document.close();
            printWindow.print();
        } else {
            alert("Aucun rapport à imprimer. Veuillez en afficher un d'abord.");
        }
    });

    function generateEmployeeReportHtml(employee) {
        const seniority = calculateSeniority(employee.dateEmbauche);
        return `
            <div class="report-section">
                <div class="report-header">
                    <h3>Rapport d'Employé - ${employee.nom}</h3>
                    <p>Numéro de Rapport: ${employee.rapportNumero}</p>
                </div>
                <div class="report-info-grid">
                    <div>
                        <p><strong>Code de Service:</strong> ${employee.codeService}</p>
                        <p><strong>Date & Lieu de Naissance:</strong> ${employee.dateNaissance} à ${employee.lieuNaissance}</p>
                        <p><strong>Age:</strong> ${employee.age} ans</p>
                        <p><strong>Sexe:</strong> ${employee.sexe}</p>
                        <p><strong>Situation Matrimoniale:</strong> ${employee.situationMatrimoniale}</p>
                        <p><strong>Nombre d'enfants:</strong> ${employee.nombreEnfant}</p>
                        <p><strong>Adresse:</strong> ${employee.adresse}</p>
                        <p><strong>Téléphone:</strong> ${employee.telephone}</p>
                        <p><strong>E-mail:</strong> ${employee.email || 'N/A'}</p>
                    </div>
                    <div>
                        <p><strong>Type d'entreprise:</strong> ${employee.typeEntreprise}</p>
                        <p><strong>Poste:</strong> ${employee.poste}</p>
                        <p><strong>Point de Vente:</strong> ${employee.pointVente}</p>
                        <p><strong>Salaire de Base:</strong> ${employee.salaireBase.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</p>
                        <p><strong>Date d'embauche:</strong> ${employee.dateEmbauche}</p>
                        <p><strong>Ancienneté:</strong> ${seniority} ans</p>
                        <p><strong>Responsable:</strong> ${employee.responsable}</p>
                        ${employee.photo ? `<div class="photo-container"><img src="${employee.photo}" alt="Photo de l'employé"></div>` : ''}
                    </div>
                </div>
            </div>
        `;
    }

    function generatePrimeReportHtml(prime) {
        const employeeCodeService = employees.find(emp => emp.id === prime.codeService)?.codeService || 'N/A';
        return `
            <div class="report-section">
                <div class="report-header">
                    <h3>Rapport de Prime - ${prime.nom}</h3>
                    <p>Numéro de Rapport: ${prime.rapportNumero}</p>
                </div>
                <div class="report-info-grid">
                    <div>
                        <p><strong>Code de Service:</strong> ${employeeCodeService}</p>
                        <p><strong>Noms & Prénoms:</strong> ${prime.nom}</p>
                        <p><strong>Type d'entreprise:</strong> ${prime.typeEntreprise}</p>
                    </div>
                    <div>
                        <p><strong>Ancienneté:</strong> ${prime.anciennete} ans</p>
                        <p><strong>Prime Global:</strong> ${prime.primeGlobal.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</p>
                        <p><strong>Responsable:</strong> ${prime.responsable}</p>
                    </div>
                </div>
            </div>
        `;
    }

    function generateJournalPaieReportHtml(entry) {
        const employeeCodeService = employees.find(emp => emp.id === entry.codeService)?.codeService || 'N/A';
        return `
            <div class="report-section">
                <div class="report-header">
                    <h3>Rapport Journal de Paie - ${entry.nom}</h3>
                    <p>Numéro de Rapport: ${entry.rapportNumero}</p>
                </div>
                <div class="report-info-grid">
                    <div>
                        <p><strong>Code de Service:</strong> ${employeeCodeService}</p>
                        <p><strong>Noms & Prénoms:</strong> ${entry.nom}</p>
                        <p><strong>Type d'entreprise:</strong> ${entry.typeEntreprise}</p>
                        <p><strong>Période:</strong> ${entry.mois} ${entry.annee}</p>
                    </div>
                    <div>
                        <p><strong>Salaire de Base:</strong> ${entry.salaireBase.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</p>
                        <p><strong>Gain Heures Supplémentaires:</strong> ${entry.gainHeuresSupp.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</p>
                        <p><strong>Gain Prime:</strong> ${entry.gainPrime.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</p>
                        <p><strong>Salaire Net:</strong> ${entry.salaireNet.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</p>
                        <p><strong>Responsable:</strong> ${entry.responsable}</p>
                    </div>
                </div>
            </div>
        `;
    }

    function generateBulletinPaieReportHtml(bulletin) {
        const employeeCodeService = employees.find(emp => emp.id === bulletin.codeService)?.codeService || 'N/A';
        return `
            <div class="report-section">
                <div class="report-header">
                    <h3>Rapport Bulletin de Paie - ${bulletin.nom}</h3>
                    <p>Numéro de Bulletin: ${bulletin.numero}</p>
                </div>
                <div class="report-info-grid">
                    <div>
                        <p><strong>Code de Service:</strong> ${employeeCodeService}</p>
                        <p><strong>Noms & Prénoms:</strong> ${bulletin.nom}</p>
                        <p><strong>Sexe:</strong> ${bulletin.sexe}</p>
                        <p><strong>Poste:</strong> ${bulletin.poste}</p>
                        <p><strong>Point de Vente:</strong> ${bulletin.pointVente}</p>
                        <p><strong>Période:</strong> ${bulletin.mois} ${bulletin.annee}</p>
                    </div>
                    <div>
                        <p><strong>Salaire de Base:</strong> ${bulletin.salaireBase.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</p>
                        <p><strong>Gain Heures Supplémentaires:</strong> ${bulletin.gainHeuresSupp.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</p>
                        <p><strong>Gain Prime:</strong> ${bulletin.gainPrime.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</p>
                        <p><strong>Salaire Net:</strong> ${bulletin.salaireNet.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' })}</p>
                        <p><strong>Responsable:</strong> ${bulletin.responsable}</p>
                        ${bulletin.photo ? `<div class="photo-container"><img src="${bulletin.photo}" alt="Photo de l'employé"></div>` : ''}
                    </div>
                </div>
            </div>
        `;
    }

    // --- Initializations ---
    updateDateTime();
    setInterval(updateDateTime, 1000); // Update time every second

    // Initial display of active section and data
    displayEmployees();
    generateEmployerRapportNumero();
    displayCompanyInfo(); // Call this to load and display company info on startup

    // Set current year for relevant inputs
    const currentYear = new Date().getFullYear();
    document.getElementById('journal-paie-annee').value = currentYear;
    document.getElementById('bulletin-paie-annee').value = currentYear;
    document.getElementById('bilan-annee').value = currentYear;
});




//CODE DE PROTECTION



// Définis le mot de passe requis
const motDePasseRequis = '00P1';

// Demande à l'utilisateur d'entrer le mot de passe
let motDePasseSaisi = prompt('Veuillez entrer le mot de passe pour accéder à l\'application.');

// Vérifie si le mot de passe saisi est correct
if (motDePasseSaisi === motDePasseRequis) {
  // Le mot de passe est correct, tu peux continuer
  alert('Accès accordé !');
  // Ici, tu peux mettre tout le code de ton application
  // Par exemple, afficher le contenu de la page
} else {
  // Le mot de passe est incorrect
  alert('Mot de passe incorrect. Accès refusé !');
  // Tu peux rediriger l'utilisateur ou cacher le contenu
  window.location.href = ''; // Exemple de redirection
}
