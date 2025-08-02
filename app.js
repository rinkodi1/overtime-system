// 時間外労働手当申請システム - JavaScript

class OvertimeApplication {
    constructor() {
        this.currentUser = null;
        this.applications = this.loadData('applications') || {};
        this.users = this.loadData('users') || this.getInitialUsers();
        this.settings = this.loadData('settings') || { historyPeriod: 2 };
        this.applicationCounter = this.loadData('applicationCounter') || 1;
        this.editingApplicationId = null;
        this.tempApplication = null;
        
        // DOMが読み込まれてから初期化
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.init());
        } else {
            this.init();
        }
    }

    init() {
        console.log('アプリケーション初期化開始');
        this.setupEventListeners();
        this.populateTimeOptions();
        this.showScreen('login-screen');
        console.log('アプリケーション初期化完了');
    }

    // 初期ユーザーデータ
    getInitialUsers() {
        return {
            "emp001": {
                "name": "田中太郎",
                "department": "営業部", 
                "position": "営業",
                "role": "employee",
                "password": "emp001",
                "isFirstLogin": true
            },
            "mgr001": {
                "name": "佐藤花子",
                "department": "営業部",
                "position": "部長", 
                "role": "manager",
                "password": "mgr001",
                "isFirstLogin": true
            },
            "adm001": {
                "name": "鈴木一郎",
                "department": "総務課",
                "position": "課長",
                "role": "admin", 
                "password": "adm001",
                "isFirstLogin": true
            }
        };
    }

    // データの保存と読み込み
    saveData(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
        } catch (e) {
            console.error('データ保存エラー:', e);
        }
    }

    loadData(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error('データ読み込みエラー:', e);
            return null;
        }
    }

    // イベントリスナーの設定
    setupEventListeners() {
        console.log('イベントリスナー設定開始');

        // ログインフォーム
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            console.log('ログインフォーム発見');
            
            // フォーム送信イベント
            loginForm.addEventListener('submit', (e) => {
                console.log('ログインフォーム送信イベント発生');
                e.preventDefault();
                this.handleLogin();
            });

            // ログインボタンの直接クリックイベントも追加
            const loginSubmitButton = loginForm.querySelector('button[type="submit"]');
            if (loginSubmitButton) {
                loginSubmitButton.addEventListener('click', (e) => {
                    console.log('ログインボタンクリックイベント発生');
                    e.preventDefault();
                    this.handleLogin();
                });
            }

            // Enterキーでのログイン
            const inputs = loginForm.querySelectorAll('input');
            inputs.forEach(input => {
                input.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') {
                        console.log('Enterキーでログイン試行');
                        e.preventDefault();
                        this.handleLogin();
                    }
                });
            });
        } else {
            console.log('ログインフォームが見つかりません');
        }

        // パスワード変更フォーム
        const passwordChangeForm = document.getElementById('password-change-form');
        if (passwordChangeForm) {
            passwordChangeForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handlePasswordChange();
            });
            
            const passwordSubmitButton = passwordChangeForm.querySelector('button[type="submit"]');
            if (passwordSubmitButton) {
                passwordSubmitButton.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.handlePasswordChange();
                });
            }
        }

        // ナビゲーション
        this.addClickListener('logout-btn', () => this.logout());
        this.addClickListener('manager-logout-btn', () => this.logout());
        this.addClickListener('admin-logout-btn', () => this.logout());

        // 職員画面
        this.addClickListener('new-application-btn', () => {
            this.clearApplicationForm();
            this.showScreen('new-application-screen');
        });
        this.addClickListener('application-history-btn', () => {
            this.loadApplicationHistory();
            this.showScreen('application-history-screen');
        });
        this.addClickListener('back-to-dashboard', () => {
            this.showEmployeeDashboard();
        });
        this.addClickListener('back-to-dashboard-history', () => {
            this.showEmployeeDashboard();
        });

        // 申請フォーム
        const applicationForm = document.getElementById('application-form');
        if (applicationForm) {
            applicationForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.showApplicationConfirm();
            });
            
            const applicationSubmitButton = applicationForm.querySelector('button[type="submit"]');
            if (applicationSubmitButton) {
                applicationSubmitButton.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.showApplicationConfirm();
                });
            }
        }

        // 時間計算
        ['start-hour', 'start-minute', 'end-hour', 'end-minute'].forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('change', () => {
                    this.calculateHours();
                });
            }
        });

        // 申請確認
        this.addClickListener('back-to-form', () => {
            this.showScreen('new-application-screen');
        });
        this.addClickListener('submit-application', () => {
            this.submitApplication();
        });

        // 部署責任者画面
        this.addClickListener('approval-status-btn', () => {
            this.loadPendingApplications();
            this.showScreen('approval-status-screen');
        });
        this.addClickListener('back-to-manager-dashboard', () => {
            this.showManagerDashboard();
        });

        // 総務課画面
        this.addClickListener('approval-confirm-btn', () => {
            this.showScreen('approval-confirm-screen');
        });
        this.addClickListener('back-to-admin-dashboard', () => {
            this.showAdminDashboard();
        });
        this.addClickListener('search-approved', () => {
            this.loadApprovedApplications();
        });
        this.addClickListener('confirm-all', () => {
            this.confirmAllApplications();
        });

        // モーダル
        this.addClickListener('modal-close', () => {
            this.hideModal();
        });
        const modal = document.getElementById('modal');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target.id === 'modal') {
                    this.hideModal();
                }
            });
        }

        console.log('イベントリスナー設定完了');
    }

    // ヘルパー関数：クリックリスナーの追加
    addClickListener(elementId, handler) {
        const element = document.getElementById(elementId);
        if (element) {
            element.addEventListener('click', handler);
            console.log(`クリックリスナー追加: ${elementId}`);
        } else {
            console.log(`要素が見つかりません: ${elementId}`);
        }
    }

    // 時間オプションの設定
    populateTimeOptions() {
        const hourElements = ['start-hour', 'end-hour'];
        hourElements.forEach(id => {
            const select = document.getElementById(id);
            if (select) {
                select.innerHTML = ''; // 既存のオプションをクリア
                for (let i = 0; i < 24; i++) {
                    const option = document.createElement('option');
                    option.value = i.toString().padStart(2, '0');
                    option.textContent = i.toString().padStart(2, '0');
                    select.appendChild(option);
                }
            }
        });
    }

    // ログイン処理
    handleLogin() {
        console.log('ログイン処理開始');
        
        const employeeIdElement = document.getElementById('employee-id');
        const passwordElement = document.getElementById('password');
        
        if (!employeeIdElement || !passwordElement) {
            console.error('ログインフォーム要素が見つかりません');
            this.showMessage('システムエラーが発生しました。', 'error');
            return;
        }

        const employeeId = employeeIdElement.value.trim();
        const password = passwordElement.value.trim();

        console.log('入力値:', { employeeId, password });

        if (!employeeId || !password) {
            this.showMessage('職員番号とパスワードを入力してください。', 'error');
            return;
        }

        const user = this.users[employeeId];
        console.log('ユーザー情報:', user);
        console.log('利用可能なユーザー:', Object.keys(this.users));

        if (!user) {
            this.showMessage('存在しない職員番号です。', 'error');
            return;
        }

        if (user.password !== password) {
            this.showMessage('パスワードが間違っています。', 'error');
            return;
        }

        this.currentUser = { id: employeeId, ...user };
        console.log('ログイン成功:', this.currentUser);

        // フォームをクリア
        employeeIdElement.value = '';
        passwordElement.value = '';

        if (user.isFirstLogin) {
            console.log('初回ログイン、パスワード変更画面へ');
            this.showScreen('password-change-screen');
        } else {
            console.log('ダッシュボードへリダイレクト');
            this.redirectToDashboard();
        }
    }

    // パスワード変更処理
    handlePasswordChange() {
        console.log('パスワード変更処理開始');
        
        const newPasswordElement = document.getElementById('new-password');
        const confirmPasswordElement = document.getElementById('confirm-password');
        
        if (!newPasswordElement || !confirmPasswordElement) {
            this.showMessage('システムエラーが発生しました。', 'error');
            return;
        }

        const newPassword = newPasswordElement.value.trim();
        const confirmPassword = confirmPasswordElement.value.trim();

        if (newPassword.length < 4) {
            this.showMessage('パスワードは4桁以上で入力してください。', 'error');
            return;
        }

        if (newPassword !== confirmPassword) {
            this.showMessage('パスワードが一致しません。', 'error');
            return;
        }

        this.users[this.currentUser.id].password = newPassword;
        this.users[this.currentUser.id].isFirstLogin = false;
        this.saveData('users', this.users);

        // フォームをクリア
        newPasswordElement.value = '';
        confirmPasswordElement.value = '';

        this.showMessage('パスワードが変更されました。', 'success');
        
        setTimeout(() => {
            this.redirectToDashboard();
        }, 1000);
    }

    // ダッシュボードへのリダイレクト
    redirectToDashboard() {
        console.log('ダッシュボードリダイレクト:', this.currentUser.role);
        
        switch (this.currentUser.role) {
            case 'employee':
                this.showEmployeeDashboard();
                break;
            case 'manager':
                this.showManagerDashboard();
                break;
            case 'admin':
                this.showAdminDashboard();
                break;
            default:
                console.error('不明な役割:', this.currentUser.role);
                this.logout();
        }
    }

    // 申請フォームのクリア
    clearApplicationForm() {
        const form = document.getElementById('application-form');
        if (form) {
            form.reset();
        }
        
        // 今日の日付を設定
        const today = new Date().toISOString().split('T')[0];
        const dateInput = document.getElementById('application-date');
        if (dateInput) {
            dateInput.value = today;
        }

        // 時間を初期化
        const startHour = document.getElementById('start-hour');
        const endHour = document.getElementById('end-hour');
        if (startHour && endHour) {
            startHour.value = '09';
            endHour.value = '18';
        }

        this.calculateHours();
        this.editingApplicationId = null;
    }

    // 職員ダッシュボード表示
    showEmployeeDashboard() {
        console.log('職員ダッシュボード表示');
        
        const userNameElement = document.getElementById('user-name');
        if (userNameElement) {
            userNameElement.textContent = this.currentUser.name;
        }
        
        this.loadApplicationStatus();
        this.showScreen('employee-dashboard');
    }

    // 申請状況の読み込み
    loadApplicationStatus() {
        const userApplications = Object.values(this.applications)
            .filter(app => app.userId === this.currentUser.id)
            .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))
            .slice(0, 10);

        const statusContainer = document.getElementById('application-status');
        if (!statusContainer) return;

        if (userApplications.length === 0) {
            statusContainer.innerHTML = '<div class="empty-state"><h3>申請がありません</h3><p>新規申請ボタンから申請を作成してください。</p></div>';
            return;
        }

        statusContainer.innerHTML = userApplications.map(app => `
            <div class="application-item">
                <div class="application-item-header">
                    <span class="application-date">${this.formatDate(app.startDateTime)}</span>
                    <div class="application-actions">
                        ${this.getStatusBadge(app.status)}
                        ${app.status === 'pending' ? `<button class="btn btn--sm btn--outline" onclick="app.editApplication('${app.id}')">変更</button>` : ''}
                    </div>
                </div>
                <div class="application-details">
                    ${this.formatTime(app.startDateTime)} - ${this.formatTime(app.endDateTime)}
                    (${this.calculateDuration(app.startDateTime, app.endDateTime)})
                </div>
            </div>
        `).join('');
    }

    // 申請履歴の読み込み
    loadApplicationHistory() {
        const twoMonthsAgo = new Date();
        twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - this.settings.historyPeriod);

        const userApplications = Object.values(this.applications)
            .filter(app => 
                app.userId === this.currentUser.id && 
                new Date(app.submittedAt) >= twoMonthsAgo
            )
            .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));

        const historyContainer = document.getElementById('history-list');
        if (!historyContainer) return;

        if (userApplications.length === 0) {
            historyContainer.innerHTML = '<div class="empty-state"><h3>履歴がありません</h3><p>過去の申請履歴はありません。</p></div>';
            return;
        }

        historyContainer.innerHTML = userApplications.map(app => `
            <div class="history-item">
                <div class="history-header">
                    <span class="history-date">${this.formatDate(app.startDateTime)} (${this.getDayOfWeek(app.startDateTime)})</span>
                    ${this.getStatusBadge(app.status)}
                </div>
                <div class="history-details">
                    <div><strong>時間:</strong> ${this.formatTime(app.startDateTime)} - ${this.formatTime(app.endDateTime)}</div>
                    <div><strong>労働時間:</strong> ${this.calculateDuration(app.startDateTime, app.endDateTime)}</div>
                    <div><strong>指揮命令者:</strong> ${app.commander}</div>
                    <div><strong>業務内容:</strong> ${app.workContent}</div>
                </div>
            </div>
        `).join('');
    }

    // 時間計算
    calculateHours() {
        const startHour = parseInt(document.getElementById('start-hour')?.value) || 0;
        const startMinute = parseInt(document.getElementById('start-minute')?.value) || 0;
        const endHour = parseInt(document.getElementById('end-hour')?.value) || 0;
        const endMinute = parseInt(document.getElementById('end-minute')?.value) || 0;

        const startTime = startHour * 60 + startMinute;
        const endTime = endHour * 60 + endMinute;
        
        let duration = endTime - startTime;
        if (duration < 0) {
            duration += 24 * 60; // 日をまたぐ場合
        }

        const hours = Math.floor(duration / 60);
        const minutes = duration % 60;

        const calculatedHoursElement = document.getElementById('calculated-hours');
        if (calculatedHoursElement) {
            calculatedHoursElement.textContent = `${hours}時間${minutes}分`;
        }
    }

    // 申請確認画面表示
    showApplicationConfirm() {
        const applicationDate = document.getElementById('application-date')?.value;
        const startHour = document.getElementById('start-hour')?.value;
        const startMinute = document.getElementById('start-minute')?.value;
        const endHour = document.getElementById('end-hour')?.value;
        const endMinute = document.getElementById('end-minute')?.value;
        const commander = document.getElementById('commander')?.value;
        const workContent = document.getElementById('work-content')?.value;
        const reason = document.getElementById('reason')?.value;

        if (!applicationDate || !commander || !workContent || !reason) {
            this.showMessage('すべての項目を入力してください。', 'error');
            return;
        }

        const startDateTime = `${applicationDate}T${startHour}:${startMinute}`;
        const endDateTime = `${applicationDate}T${endHour}:${endMinute}`;
        const duration = this.calculateDuration(startDateTime, endDateTime);

        const confirmDetails = document.getElementById('confirm-details');
        if (confirmDetails) {
            confirmDetails.innerHTML = `
                <div class="confirm-item">
                    <span class="confirm-label">申請日:</span>
                    <span class="confirm-value">${this.formatDate(applicationDate)} (${this.getDayOfWeek(applicationDate)})</span>
                </div>
                <div class="confirm-item">
                    <span class="confirm-label">時間:</span>
                    <span class="confirm-value">${this.formatTime(startDateTime)} - ${this.formatTime(endDateTime)}</span>
                </div>
                <div class="confirm-item">
                    <span class="confirm-label">申請労働時間:</span>
                    <span class="confirm-value">${duration}</span>
                </div>
                <div class="confirm-item">
                    <span class="confirm-label">指揮命令者:</span>
                    <span class="confirm-value">${commander}</span>
                </div>
                <div class="confirm-item">
                    <span class="confirm-label">業務内容:</span>
                    <span class="confirm-value">${workContent}</span>
                </div>
                <div class="confirm-item">
                    <span class="confirm-label">理由:</span>
                    <span class="confirm-value">${reason}</span>
                </div>
            `;
        }

        // 確認データを一時保存
        this.tempApplication = {
            startDateTime,
            endDateTime,
            commander,
            workContent,
            reason
        };

        this.showScreen('application-confirm-screen');
    }

    // 申請送信
    submitApplication() {
        if (!this.tempApplication) return;

        let applicationId;
        
        if (this.editingApplicationId) {
            // 既存申請の更新
            applicationId = this.editingApplicationId;
            this.applications[applicationId] = {
                ...this.applications[applicationId],
                ...this.tempApplication,
                updatedAt: new Date().toISOString()
            };
            this.showMessage('申請が更新されました。', 'success');
        } else {
            // 新規申請
            applicationId = `app${this.applicationCounter.toString().padStart(3, '0')}`;
            this.applicationCounter++;

            this.applications[applicationId] = {
                id: applicationId,
                userId: this.currentUser.id,
                userName: this.currentUser.name,
                department: this.currentUser.department,
                ...this.tempApplication,
                status: 'pending',
                submittedAt: new Date().toISOString(),
                reviewedAt: null,
                reviewedBy: null,
                comment: ''
            };
            this.showMessage('申請が送信されました。', 'success');
        }

        this.saveData('applications', this.applications);
        this.saveData('applicationCounter', this.applicationCounter);

        this.tempApplication = null;
        this.editingApplicationId = null;
        
        setTimeout(() => {
            this.showEmployeeDashboard();
        }, 1000);
    }

    // 部署責任者ダッシュボード表示
    showManagerDashboard() {
        const managerNameElement = document.getElementById('manager-name');
        if (managerNameElement) {
            managerNameElement.textContent = this.currentUser.name;
        }
        this.loadDepartmentStatus();
        this.showScreen('manager-dashboard');
    }

    // 部署状況の読み込み
    loadDepartmentStatus() {
        const departmentApplications = Object.values(this.applications)
            .filter(app => {
                const user = this.users[app.userId];
                return user && user.department === this.currentUser.department;
            });

        const statusCounts = {
            pending: 0,
            approved: 0,
            rejected: 0,
            confirmed: 0
        };

        departmentApplications.forEach(app => {
            if (statusCounts.hasOwnProperty(app.status)) {
                statusCounts[app.status]++;
            }
        });

        const statusContainer = document.getElementById('department-status');
        if (statusContainer) {
            statusContainer.innerHTML = `
                <div class="status-card status-card--pending">
                    <span class="status-number">${statusCounts.pending}</span>
                    <span class="status-label">未読</span>
                </div>
                <div class="status-card status-card--approved">
                    <span class="status-number">${statusCounts.approved}</span>
                    <span class="status-label">承認</span>
                </div>
                <div class="status-card status-card--rejected">
                    <span class="status-number">${statusCounts.rejected}</span>
                    <span class="status-label">却下</span>
                </div>
                <div class="status-card status-card--confirmed">
                    <span class="status-number">${statusCounts.confirmed}</span>
                    <span class="status-label">確定</span>
                </div>
            `;
        }
    }

    // 承認待ち申請の読み込み
    loadPendingApplications() {
        const pendingApplications = Object.values(this.applications)
            .filter(app => {
                const user = this.users[app.userId];
                return user && user.department === this.currentUser.department && app.status === 'pending';
            })
            .sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt));

        const pendingContainer = document.getElementById('pending-applications');
        if (!pendingContainer) return;

        if (pendingApplications.length === 0) {
            pendingContainer.innerHTML = '<div class="empty-state"><h3>承認待ち申請がありません</h3></div>';
            return;
        }

        pendingContainer.innerHTML = pendingApplications.map(app => `
            <div class="pending-item">
                <div class="pending-header">
                    <div class="pending-info">
                        <div class="pending-employee">${app.userName}</div>
                        <div class="pending-date">${this.formatDate(app.startDateTime)} (${this.getDayOfWeek(app.startDateTime)})</div>
                    </div>
                </div>
                <div class="pending-details">
                    <div class="pending-detail-item">
                        <span>時間:</span>
                        <span>${this.formatTime(app.startDateTime)} - ${this.formatTime(app.endDateTime)}</span>
                    </div>
                    <div class="pending-detail-item">
                        <span>申請労働時間:</span>
                        <span>${this.calculateDuration(app.startDateTime, app.endDateTime)}</span>
                    </div>
                    <div class="pending-detail-item">
                        <span>指揮命令者:</span>
                        <span>${app.commander}</span>
                    </div>
                    <div class="pending-detail-item">
                        <span>業務内容:</span>
                        <span>${app.workContent}</span>
                    </div>
                    <div class="pending-detail-item">
                        <span>理由:</span>
                        <span>${app.reason}</span>
                    </div>
                </div>
                <div class="approval-form">
                    <div class="approval-options">
                        <label>
                            <input type="radio" name="approval-${app.id}" value="approved">
                            承認
                        </label>
                        <label>
                            <input type="radio" name="approval-${app.id}" value="rejected">
                            却下
                        </label>
                        <label>
                            <input type="radio" name="approval-${app.id}" value="partially_approved">
                            一部承認
                        </label>
                    </div>
                    <div class="form-group">
                        <textarea placeholder="コメント（任意）" id="comment-${app.id}" class="form-control" rows="2"></textarea>
                    </div>
                    <button class="btn btn--primary btn--sm" onclick="app.processApproval('${app.id}')">決定</button>
                </div>
            </div>
        `).join('');
    }

    // 承認処理
    processApproval(applicationId) {
        const selectedOption = document.querySelector(`input[name="approval-${applicationId}"]:checked`);
        if (!selectedOption) {
            this.showMessage('承認・却下・一部承認のいずれかを選択してください。', 'error');
            return;
        }

        const comment = document.getElementById(`comment-${applicationId}`)?.value || '';
        const application = this.applications[applicationId];

        application.status = selectedOption.value;
        application.reviewedAt = new Date().toISOString();
        application.reviewedBy = this.currentUser.id;
        application.comment = comment;

        this.saveData('applications', this.applications);
        this.showMessage('承認処理が完了しました。', 'success');
        setTimeout(() => {
            this.loadPendingApplications();
        }, 1000);
    }

    // 総務課ダッシュボード表示
    showAdminDashboard() {
        const adminNameElement = document.getElementById('admin-name');
        if (adminNameElement) {
            adminNameElement.textContent = this.currentUser.name;
        }
        this.showScreen('admin-dashboard');
    }

    // 承認済み申請の読み込み
    loadApprovedApplications() {
        const approvedApplications = Object.values(this.applications)
            .filter(app => app.status === 'approved' || app.status === 'partially_approved')
            .sort((a, b) => new Date(b.reviewedAt) - new Date(a.reviewedAt));

        const approvedContainer = document.getElementById('approved-applications');
        if (!approvedContainer) return;

        if (approvedApplications.length === 0) {
            approvedContainer.innerHTML = '<div class="empty-state"><h3>確定待ちの承認済み申請がありません</h3></div>';
            return;
        }

        approvedContainer.innerHTML = approvedApplications.map(app => `
            <div class="approved-item">
                <div class="approved-info">
                    <div><strong>${app.userName}</strong> (${app.department})</div>
                    <div>${this.formatDate(app.startDateTime)} ${this.formatTime(app.startDateTime)} - ${this.formatTime(app.endDateTime)}</div>
                    <div>申請労働時間: ${this.calculateDuration(app.startDateTime, app.endDateTime)}</div>
                </div>
                <div class="approved-checkbox">
                    <input type="checkbox" id="confirm-${app.id}" value="${app.id}">
                </div>
            </div>
        `).join('');
    }

    // 一括確定処理
    confirmAllApplications() {
        const checkboxes = document.querySelectorAll('#approved-applications input[type="checkbox"]:checked');
        if (checkboxes.length === 0) {
            this.showMessage('確定する申請を選択してください。', 'error');
            return;
        }

        checkboxes.forEach(checkbox => {
            const applicationId = checkbox.value;
            this.applications[applicationId].status = 'confirmed';
            this.applications[applicationId].confirmedAt = new Date().toISOString();
            this.applications[applicationId].confirmedBy = this.currentUser.id;
        });

        this.saveData('applications', this.applications);
        this.showMessage(`${checkboxes.length}件の申請を確定しました。`, 'success');
        setTimeout(() => {
            this.loadApprovedApplications();
        }, 1000);
    }

    // ユーティリティ関数
    showScreen(screenId) {
        console.log('画面切り替え:', screenId);
        
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
            screen.classList.add('hidden');
        });
        
        const targetScreen = document.getElementById(screenId);
        if (targetScreen) {
            targetScreen.classList.remove('hidden');
            targetScreen.classList.add('active');
        } else {
            console.error('画面が見つかりません:', screenId);
        }
    }

    showMessage(message, type = 'info') {
        console.log('メッセージ表示:', message, type);
        
        const messageEl = document.getElementById('message');
        const messageText = document.getElementById('message-text');
        
        if (messageEl && messageText) {
            messageEl.className = `message message--${type}`;
            messageText.textContent = message;
            
            messageEl.classList.remove('hidden');
            messageEl.classList.add('show');
            
            setTimeout(() => {
                messageEl.classList.remove('show');
                setTimeout(() => {
                    messageEl.classList.add('hidden');
                }, 300);
            }, 3000);
        }
    }

    showModal(title, content, footer = '') {
        const modalTitle = document.getElementById('modal-title');
        const modalBody = document.getElementById('modal-body');
        const modalFooter = document.getElementById('modal-footer');
        const modal = document.getElementById('modal');
        
        if (modalTitle) modalTitle.textContent = title;
        if (modalBody) modalBody.innerHTML = content;
        if (modalFooter) modalFooter.innerHTML = footer;
        if (modal) modal.classList.remove('hidden');
    }

    hideModal() {
        const modal = document.getElementById('modal');
        if (modal) {
            modal.classList.add('hidden');
        }
    }

    logout() {
        console.log('ログアウト');
        this.currentUser = null;
        this.showScreen('login-screen');
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.reset();
        }
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('ja-JP');
    }

    formatTime(dateTimeString) {
        const date = new Date(dateTimeString);
        return date.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
    }

    getDayOfWeek(dateString) {
        const date = new Date(dateString);
        const days = ['日', '月', '火', '水', '木', '金', '土'];
        return days[date.getDay()];
    }

    calculateDuration(startDateTime, endDateTime) {
        const start = new Date(startDateTime);
        const end = new Date(endDateTime);
        let diff = end.getTime() - start.getTime();
        
        if (diff < 0) {
            diff += 24 * 60 * 60 * 1000; // 日をまたぐ場合
        }
        
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        
        return `${hours}時間${minutes}分`;
    }

    getStatusBadge(status) {
        const statusMap = {
            'pending': { text: '未読', class: 'status--warning' },
            'approved': { text: '承認', class: 'status--success' },
            'rejected': { text: '却下', class: 'status--error' },
            'partially_approved': { text: '一部承認', class: 'status--info' },
            'confirmed': { text: '確定', class: 'status--success' }
        };
        
        const statusInfo = statusMap[status] || { text: '不明', class: 'status--info' };
        return `<span class="status ${statusInfo.class}">${statusInfo.text}</span>`;
    }

    editApplication(applicationId) {
        // 申請変更機能の実装
        const application = this.applications[applicationId];
        if (!application || application.status !== 'pending') {
            this.showMessage('この申請は変更できません。', 'error');
            return;
        }

        // フォームに既存データを設定
        const startDate = new Date(application.startDateTime);
        const applicationDateElement = document.getElementById('application-date');
        const startHourElement = document.getElementById('start-hour');
        const startMinuteElement = document.getElementById('start-minute');
        const endHourElement = document.getElementById('end-hour');
        const endMinuteElement = document.getElementById('end-minute');
        const commanderElement = document.getElementById('commander');
        const workContentElement = document.getElementById('work-content');
        const reasonElement = document.getElementById('reason');

        if (applicationDateElement) {
            applicationDateElement.value = startDate.toISOString().split('T')[0];
        }
        if (startHourElement) {
            startHourElement.value = startDate.getHours().toString().padStart(2, '0');
        }
        if (startMinuteElement) {
            startMinuteElement.value = startDate.getMinutes().toString().padStart(2, '0');
        }
        
        const endDate = new Date(application.endDateTime);
        if (endHourElement) {
            endHourElement.value = endDate.getHours().toString().padStart(2, '0');
        }
        if (endMinuteElement) {
            endMinuteElement.value = endDate.getMinutes().toString().padStart(2, '0');
        }
        
        if (commanderElement) {
            commanderElement.value = application.commander;
        }
        if (workContentElement) {
            workContentElement.value = application.workContent;
        }
        if (reasonElement) {
            reasonElement.value = application.reason;
        }

        this.editingApplicationId = applicationId;
        this.calculateHours();
        this.showScreen('new-application-screen');
    }
}

// アプリケーション初期化
const app = new OvertimeApplication();