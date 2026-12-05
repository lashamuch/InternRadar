function getFormatIconName(format) {
  if (format === 'Remote') return 'laptop';
  if (format === 'Hybrid') return 'layers';
  return 'building-2';
}

function updateMatchSummaryWidget() {
  const totalJobs = jobsData.length;
  const matchingJobs = jobsData.filter(job => {
    const effectiveMatch = Math.max(job.matchPercent, job.boostedMatchPercent || 0);
    return effectiveMatch >= 51;
  }).length;

  const pct = Math.round((matchingJobs / totalJobs) * 100);
  document.getElementById('match-summary-count').textContent = `${matchingJobs} / ${totalJobs} ვაკანსია`;
  document.getElementById('match-summary-percent').textContent = `${pct}%`;
  document.getElementById('match-summary-bar').style.width = `${pct}%`;

  const ring = document.getElementById('match-summary-ring');
  if (ring) {
    const circumference = 91.1;
    ring.style.strokeDashoffset = circumference - (pct / 100) * circumference;
  }
}

function renderJobs() {
  const grid = document.getElementById('jobs-grid');
  const emptyState = document.getElementById('empty-state');
  const paginationStatus = document.getElementById('pagination-status-text');
  const searchQuery = document.getElementById('search-input').value.trim().toLowerCase();
  const formatFilter = document.getElementById('format-filter').value;

  const filtered = jobsData.filter(job => {
    if (userState.activeTab === 'applications' && !job.applied) return false;
    if (userState.activeTab === 'saved' && !job.saved) return false;
    if (formatFilter !== 'all' && job.format !== formatFilter) return false;

    if (searchQuery) {
      const inTitle = job.title.toLowerCase().includes(searchQuery);
      const inCompany = job.company.toLowerCase().includes(searchQuery);
      const inDesc = job.description.toLowerCase().includes(searchQuery);
      const inTags = job.tags.some(tag => tag.toLowerCase().includes(searchQuery));
      if (!inTitle && !inCompany && !inDesc && !inTags) return false;
    }
    return true;
  });

  const visibleJobs = filtered.slice(0, userState.visibleLimit);

  document.getElementById('visible-jobs-count').textContent = filtered.length;
  const totalApps = jobsData.filter(j => j.applied).length;
  document.getElementById('app-count-badge').textContent = totalApps;
  document.getElementById('mobile-app-count').textContent = totalApps;

  const totalSaved = jobsData.filter(j => j.saved).length;
  document.getElementById('saved-count-badge').textContent = totalSaved;
  document.getElementById('mobile-saved-count').textContent = totalSaved;

  if (filtered.length === 0) {
    grid.innerHTML = '';
    paginationStatus.textContent = '';
    emptyState.classList.remove('hidden');
    lucide.createIcons();
    return;
  } else {
    emptyState.classList.add('hidden');
    paginationStatus.textContent = `ნაჩვენებია ${visibleJobs.length} / ${filtered.length} ვაკანსია`;
  }

  grid.innerHTML = visibleJobs.map(job => {
    const isHighMatch = job.matchPercent >= 88;
    const isLowMatch = job.matchPercent < 51;
    const matchColorClass = isHighMatch
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200/90'
      : isLowMatch
        ? 'bg-gray-100 text-gray-600 border-gray-200'
        : 'bg-blue-50 text-[#007AFF] border-blue-200/90';

    const formatBadgeClass = job.format === 'Remote'
      ? 'bg-violet-50 text-violet-700 border-violet-200/70'
      : job.format === 'Hybrid'
        ? 'bg-sky-50 text-sky-700 border-sky-200/70'
        : 'bg-slate-100 text-slate-700 border-slate-200/80';

    return `
      <article class="group relative bg-white rounded-2xl border border-gray-200/90 p-5 shadow-mac hover:shadow-macHover hover:border-blue-300/80 transition-all duration-200 flex flex-col justify-between">
        
        <div>
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-12 h-12 squircle overflow-hidden shadow-xs border border-black/5 shrink-0">
                ${companyLogos[job.logoKey]}
              </div>

              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-xs font-bold text-gray-800 truncate">${job.company}</span>
                  
                  <span class="relative tooltip-trigger inline-flex items-center text-[#007AFF] cursor-default">
                    <i data-lucide="badge-check" class="w-4 h-4 fill-blue-50"></i>
                    <span class="tooltip-box absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 px-2.5 py-1 rounded-lg bg-gray-900 text-white text-[11px] font-medium whitespace-nowrap shadow-lg z-30 pointer-events-none">
                      გადამოწმებული კომპანია
                    </span>
                  </span>

                  <span class="text-gray-300 text-xs">•</span>

                  <span class="inline-flex items-center gap-1 text-[11px] text-gray-400">
                    <i data-lucide="clock" class="w-3 h-3"></i>
                    <span>${job.postedAgo}</span>
                  </span>
                </div>

                <div class="mt-1.5">
                  <span class="relative tooltip-trigger inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${formatBadgeClass} cursor-default">
                    <i data-lucide="${getFormatIconName(job.format)}" class="w-3 h-3"></i>
                    <span>${job.formatLabel}</span>
                    <span class="tooltip-box absolute left-0 bottom-full mb-1.5 px-2.5 py-1 rounded-lg bg-gray-900 text-white text-[11px] font-medium whitespace-nowrap shadow-lg z-30 pointer-events-none">
                      ${job.formatTooltip}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            <div class="flex items-center gap-1.5 shrink-0">
              <div class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${matchColorClass}">
                <i data-lucide="target" class="w-3.5 h-3.5"></i>
                <span>${job.matchPercent}%</span>
              </div>

              ${job.hasRecommendation ? `
                <div class="relative popover-trigger">
                  <button
                    type="button"
                    onclick="togglePopover(event, 'popover-${job.id}')"
                    aria-label="CV რეკომენდაცია"
                    class="w-7 h-7 rounded-full ${job.boosted ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-amber-50 hover:bg-amber-100 text-amber-600 border-amber-200/90'} border flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-amber-400/40"
                  >
                    <i data-lucide="${job.boosted ? 'check' : 'sparkles'}" class="w-3.5 h-3.5"></i>
                  </button>

                  <div
                    id="popover-${job.id}"
                    class="popover-box absolute right-0 mt-2 w-72 rounded-2xl bg-white border border-gray-200 p-3.5 shadow-popover z-30 text-left"
                  >
                    <div class="flex items-center justify-between mb-1.5">
                      <span class="text-[11px] font-bold uppercase tracking-wider text-amber-600 flex items-center gap-1">
                        <i data-lucide="sparkles" class="w-3.5 h-3.5"></i>
                        CV რეკომენდაცია
                      </span>
                      <span class="text-[11px] font-semibold text-emerald-600">
                        ${job.boosted ? 'განახლებულია' : `პოტენციალი: ${job.boostedMatchPercent}%`}
                      </span>
                    </div>
                    <p class="text-xs text-gray-700 leading-relaxed">
                      ${job.boosted
                        ? 'შენი CV განახლდა და შესაბამისობა გაიზარდა!'
                        : job.tipText}
                    </p>
                    ${!job.boosted ? `
                      <div class="mt-2.5 pt-2 border-t border-gray-100">
                        <button
                          type="button"
                          onclick="openCvModal(${job.id})"
                          class="text-xs font-semibold text-[#007AFF] hover:text-[#0062CC] inline-flex items-center gap-1"
                        >
                          <span>CV-ს სწრაფი რედაქტირება</span>
                          <i data-lucide="arrow-up-right" class="w-3.5 h-3.5"></i>
                        </button>
                      </div>
                    ` : ''}
                  </div>
                </div>
              ` : ''}
            </div>
          </div>

          <div class="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 class="text-base sm:text-[17px] font-bold text-gray-900 group-hover:text-[#007AFF] transition-colors leading-snug">
              ${job.title}
            </h3>

            <div class="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50/80 border border-emerald-200/70 text-emerald-800 text-xs font-bold shrink-0">
              <i data-lucide="banknote" class="w-3.5 h-3.5 text-emerald-600"></i>
              <span>${job.salary}</span>
            </div>
          </div>

          <p class="mt-2.5 text-xs sm:text-[13px] text-gray-600 leading-relaxed line-clamp-3">
            ${job.description}
          </p>

          <div class="mt-3.5 flex flex-wrap gap-1.5">
            ${job.tags.map(tag => `
              <span class="px-2.5 py-1 rounded-lg bg-[#F4F6F9] hover:bg-blue-50/70 text-gray-700 text-xs font-medium border border-gray-200/70 transition-colors">
                ${tag}
              </span>
            `).join('')}
          </div>
        </div>

        <div class="mt-5 pt-4 border-t border-gray-100 flex items-center gap-2.5">
          ${job.applied === true ? `
            <button
              type="button"
              disabled
              aria-disabled="true"
              class="flex-1 py-2.5 px-4 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/90 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 cursor-not-allowed select-none"
            >
              <i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-600"></i>
              <span>განაცხადი გაგზავნილია</span>
            </button>
          ` : `
            <button
              type="button"
              onclick="applyToJob(${job.id})"
              class="flex-1 py-2.5 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0062CC] active:scale-[0.99] text-white text-xs sm:text-sm font-semibold shadow-xs transition-all flex items-center justify-center gap-2"
            >
              <i data-lucide="send" class="w-3.5 h-3.5"></i>
              <span>განაცხადის გაგზავნა</span>
            </button>
          `}

          <button
            type="button"
            onclick="toggleSaveJob(${job.id})"
            title="${job.saved ? 'შენახულებიდან წაშლა' : 'ვაკანსიის შენახვა'}"
            aria-label="ვაკანსიის შენახვა"
            class="p-2.5 rounded-xl border ${job.saved ? 'bg-blue-50 border-blue-200 text-[#007AFF]' : 'bg-white border-gray-200 text-gray-400 hover:text-gray-700 hover:bg-gray-50'} transition-colors"
          >
            <i data-lucide="bookmark" class="w-4 h-4 ${job.saved ? 'fill-[#007AFF]' : ''}"></i>
          </button>
        </div>

      </article>
    `;
  }).join('');

  lucide.createIcons();
}

function setupInfiniteScroll() {
  const sentinel = document.getElementById('infinite-scroll-sentinel');
  const loader = document.getElementById('scroll-loader');
  if (!sentinel) return;

  const observer = new IntersectionObserver((entries) => {
    const entry = entries[0];
    if (!entry.isIntersecting || userState.isLoadingMore) return;

    const searchQuery = document.getElementById('search-input').value.trim().toLowerCase();
    const formatFilter = document.getElementById('format-filter').value;
    const filteredTotal = jobsData.filter(job => {
      if (userState.activeTab === 'applications' && !job.applied) return false;
      if (userState.activeTab === 'saved' && !job.saved) return false;
      if (formatFilter !== 'all' && job.format !== formatFilter) return false;
      if (searchQuery) {
        const inTitle = job.title.toLowerCase().includes(searchQuery);
        const inCompany = job.company.toLowerCase().includes(searchQuery);
        const inDesc = job.description.toLowerCase().includes(searchQuery);
        const inTags = job.tags.some(tag => tag.toLowerCase().includes(searchQuery));
        if (!inTitle && !inCompany && !inDesc && !inTags) return false;
      }
      return true;
    }).length;

    if (userState.visibleLimit >= filteredTotal) return;

    userState.isLoadingMore = true;
    loader.classList.remove('hidden');
    loader.classList.add('flex');

    setTimeout(() => {
      userState.visibleLimit += 10;
      userState.isLoadingMore = false;
      loader.classList.add('hidden');
      loader.classList.remove('flex');
      renderJobs();
    }, 380);
  }, {
    rootMargin: '120px'
  });

  observer.observe(sentinel);
}

function applyToJob(jobId) {
  const job = jobsData.find(j => j.id === jobId);
  if (!job || job.applied) return;

  job.applied = true;
  renderJobs();
  showToast(`განაცხადი წარმატებით გაიგზავნა (${job.company})`);
}

function toggleSaveJob(jobId) {
  const job = jobsData.find(j => j.id === jobId);
  if (!job) return;

  job.saved = !job.saved;
  renderJobs();
  showToast(job.saved ? 'ვაკანსია დაემატა შენახულებში' : 'ვაკანსია წაიშალა შენახულებიდან');
}

function switchTab(tabName) {
  userState.activeTab = tabName;
  userState.visibleLimit = 10;

  const tabs = ['vacancies', 'applications', 'saved'];
  tabs.forEach(t => {
    const btn = document.getElementById(`nav-${t}`);
    if (!btn) return;
    if (t === tabName) {
      btn.className = 'nav-btn px-3.5 py-2 rounded-xl text-sm font-semibold bg-blue-50/90 text-[#007AFF] transition-colors flex items-center gap-2';
    } else {
      btn.className = 'nav-btn px-3.5 py-2 rounded-xl text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100/80 transition-colors flex items-center gap-2';
    }
  });

  const heading = document.getElementById('section-heading');
  if (tabName === 'vacancies') heading.textContent = 'ვაკანსიები';
  if (tabName === 'applications') heading.textContent = 'ჩემი განაცხადები';
  if (tabName === 'saved') heading.textContent = 'შენახული ვაკანსიები';

  renderJobs();
}

function applyFilters() {
  userState.visibleLimit = 10;
  renderJobs();
}

function resetFilters() {
  document.getElementById('search-input').value = '';
  document.getElementById('format-filter').value = 'all';
  userState.visibleLimit = 10;
  renderJobs();
}

function toggleProfileDropdown(event) {
  event.stopPropagation();
  const dropdown = document.getElementById('profile-dropdown');
  const chevron = document.getElementById('profile-chevron');
  if (dropdown.classList.contains('hidden')) {
    dropdown.classList.remove('hidden');
    chevron.classList.add('rotate-180');
  } else {
    closeProfileDropdown();
  }
}

function closeProfileDropdown() {
  const dropdown = document.getElementById('profile-dropdown');
  const chevron = document.getElementById('profile-chevron');
  dropdown.classList.add('hidden');
  chevron.classList.remove('rotate-180');
}

function toggleMobileMenu() {
  document.getElementById('mobile-menu').classList.toggle('hidden');
}

function togglePopover(event, popoverId) {
  event.stopPropagation();
  const target = document.getElementById(popoverId);
  const isCurrentlyActive = target.classList.contains('active');
  document.querySelectorAll('.popover-box').forEach(el => el.classList.remove('active'));
  if (!isCurrentlyActive) target.classList.add('active');
}

document.addEventListener('click', (e) => {
  const profileContainer = document.getElementById('profile-dropdown-container');
  if (profileContainer && !profileContainer.contains(e.target)) {
    closeProfileDropdown();
  }
  if (!e.target.closest('.popover-trigger')) {
    document.querySelectorAll('.popover-box').forEach(el => el.classList.remove('active'));
  }
});

function openCvModal(jobId = null) {
  userState.activeModalJobId = jobId;
  switchCvModalTab('edit');

  const modal = document.getElementById('cv-modal');
  const tipBanner = document.getElementById('modal-tip-banner');

  if (jobId) {
    const job = jobsData.find(j => j.id === jobId);
    if (job && job.hasRecommendation && !job.boosted) {
      tipBanner.classList.remove('hidden');
      document.getElementById('modal-tip-title').textContent = `რეკომენდაცია: ${job.title} (${job.company})`;
      document.getElementById('modal-tip-text').textContent = job.tipText;
    } else {
      tipBanner.classList.add('hidden');
    }
  } else {
    tipBanner.classList.add('hidden');
  }

  renderUserSkills();
  modal.classList.remove('hidden');
  lucide.createIcons();
}

function closeCvModal() {
  document.getElementById('cv-modal').classList.add('hidden');
  userState.activeModalJobId = null;
}

function switchCvModalTab(tab) {
  const editBtn = document.getElementById('cv-tab-edit');
  const uploadBtn = document.getElementById('cv-tab-upload');
  const editPanel = document.getElementById('cv-panel-edit');
  const uploadPanel = document.getElementById('cv-panel-upload');

  if (tab === 'edit') {
    editBtn.className = 'py-2 px-3 rounded-lg bg-white text-gray-900 shadow-2xs text-xs font-semibold flex items-center justify-center gap-1.5 transition-all';
    uploadBtn.className = 'py-2 px-3 rounded-lg text-gray-600 hover:text-gray-900 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all';
    editPanel.classList.remove('hidden');
    uploadPanel.classList.add('hidden');
  } else {
    uploadBtn.className = 'py-2 px-3 rounded-lg bg-white text-gray-900 shadow-2xs text-xs font-semibold flex items-center justify-center gap-1.5 transition-all';
    editBtn.className = 'py-2 px-3 rounded-lg text-gray-600 hover:text-gray-900 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all';
    uploadPanel.classList.remove('hidden');
    editPanel.classList.add('hidden');
  }
  lucide.createIcons();
}

function handleCvFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  document.getElementById('current-cv-filename').textContent = file.name;
  showToast(`ახალი CV (${file.name}) წარმატებით აიტვირთა`);
}

function renderUserSkills() {
  const modalList = document.getElementById('modal-skills-list');
  modalList.innerHTML = userState.skills.map((skill, index) => `
    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-xs font-medium text-gray-800 shadow-2xs">
      <span>${skill}</span>
      <button onclick="removeSkill(${index})" class="text-gray-400 hover:text-red-500 font-bold leading-none" title="წაშლა">×</button>
    </span>
  `).join('');
}

function applySuggestedSkill() {
  if (!userState.activeModalJobId) return;
  const job = jobsData.find(j => j.id === userState.activeModalJobId);
  if (!job) return;

  job.suggestedSkillsToAdd.forEach(skill => {
    if (!userState.skills.includes(skill)) {
      userState.skills.push(skill);
    }
  });

  job.matchPercent = job.boostedMatchPercent;
  job.boosted = true;

  document.getElementById('modal-tip-banner').classList.add('hidden');
  renderUserSkills();
  updateMatchSummaryWidget();
  renderJobs();
  showToast(`CV განახლდა — შესაბამისობა გაიზარდა ${job.matchPercent}%-მდე`);
}

function addCustomSkill() {
  const input = document.getElementById('new-skill-input');
  const val = input.value.trim();
  if (!val) return;

  if (!userState.skills.includes(val)) {
    userState.skills.push(val);
    renderUserSkills();
    updateMatchSummaryWidget();
    showToast(`უნარი „${val}“ დაემატა CV-ში`);
  }
  input.value = '';
}

function removeSkill(index) {
  userState.skills.splice(index, 1);
  renderUserSkills();
}

function openSettingsModal() {
  document.getElementById('settings-modal').classList.remove('hidden');
  lucide.createIcons();
}

function closeSettingsModal() {
  document.getElementById('settings-modal').classList.add('hidden');
}

function showToast(message) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast-enter pointer-events-auto flex items-center gap-2.5 bg-gray-900/95 backdrop-blur-md text-white px-4 py-3 rounded-2xl shadow-xl border border-white/10 text-xs sm:text-sm font-medium';
  toast.innerHTML = `
    <span class="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
      <i data-lucide="check" class="w-3.5 h-3.5"></i>
    </span>
    <span>${message}</span>
  `;
  container.appendChild(toast);
  lucide.createIcons();

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'all 0.25s ease';
    setTimeout(() => toast.remove(), 260);
  }, 3200);
}

document.addEventListener('DOMContentLoaded', () => {
  renderUserSkills();
  updateMatchSummaryWidget();
  renderJobs();
  setupInfiniteScroll();
  lucide.createIcons();
});