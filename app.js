let globalEmployees = [];
let hierarchy = {};
let roots = [];
let namesDict = {};
let expandedNodes = new Set();
let currentLayout = 'horizontal';

document.addEventListener("DOMContentLoaded", () => {
    loadData();

    document.getElementById('btn-horizontal').addEventListener('click', () => {
        currentLayout = 'horizontal';
        document.getElementById('btn-horizontal').classList.add('active');
        document.getElementById('btn-vertical').classList.remove('active');
        document.getElementById('chart-container').className = 'layout-horizontal';
        renderChart();
    });

    document.getElementById('btn-vertical').addEventListener('click', () => {
        currentLayout = 'vertical';
        document.getElementById('btn-vertical').classList.add('active');
        document.getElementById('btn-horizontal').classList.remove('active');
        document.getElementById('chart-container').className = 'layout-vertical';
        renderChart();
    });
});



function loadData() {
    fetch('org_data.json')
        .then(response => {
            if (!response.ok) {
                throw new Error("Failed to load local org_data.json");
            }
            return response.json();
        })
        .then(data => {
            renderErrors(data.errors);
            globalEmployees = data.employees || data; // Ensure object matches api
            if (data.employees) {
                buildInternalState(data.employees);
            } else {
                buildInternalState(data);
            }

            if (roots.length > 0) {
                expandedNodes.add(roots[0].name);
            }
            renderChart();
        })
        .catch(error => {
            console.error("Error loading org data:", error);
            document.getElementById('chart-container').innerHTML = `<p style="color:red;">Failed to load org chart data. Have you generated org_data.json yet?</p>`;
        });
}

function renderErrors(errors) {
    const container = document.getElementById('error-container');
    const list = document.getElementById('error-list');

    if (errors && errors.length > 0) {
        container.classList.remove('hidden');
        list.innerHTML = "";
        errors.forEach(err => {
            const li = document.createElement('li');
            li.textContent = err;
            list.appendChild(li);
        });
    } else {
        container.classList.add('hidden');
    }
}

function buildInternalState(employees) {
    hierarchy = {};
    roots = [];
    namesDict = {};

    employees.forEach(emp => {
        namesDict[emp.name] = emp;
        hierarchy[emp.name] = [];
    });

    employees.forEach(emp => {
        const manager = emp.reportsTo;
        if (manager && namesDict[manager]) {
            hierarchy[manager].push(emp);
        } else {
            roots.push(emp);
        }
    });
}

window.toggleFocus = function (name) {
    if (expandedNodes.has(name)) {
        expandedNodes.delete(name);
    } else {
        expandedNodes.add(name);
    }
    renderChart();
};

// function createSmallCardHtml(emp, hasChildren) {
//     const titleHtml = emp.title 
//         ? `<div class="title">${emp.title}</div>` 
//         : '';

//     // ✅ NEW: Email HTML block (compact version)
//     const emailHtml = emp.email ? `
//         <div class="email-container">
//             <svg class="email-icon" viewBox="0 0 24 24" fill="none" 
//                  stroke="currentColor" stroke-width="2"
//                  stroke-linecap="round" stroke-linejoin="round">
//                 <rect x="2" y="4" width="20" height="16" rx="2"></rect>
//                 <polyline points="2,4 12,13 22,4"></polyline>
//             </svg>
//             <a class="email-address"
//                href="mailto:${emp.email}"
//                title="${emp.email}"
//                onclick="event.stopPropagation()">
//                 ${emp.email}
//             </a>
//         </div>
//     ` : '';

//     const childrenIndicator = hasChildren 
//         ? `<div class="children-indicator">+</div>` 
//         : '';

//     return `
//         <div class="small-card">
//             <div class="name">${emp.name}</div>
//             ${titleHtml}
//             ${emailHtml}
//             ${childrenIndicator}
//         </div>
//     `;
// }

function createSmallCardHtml(emp, hasChildren) {
    let titleHtml = emp.title ? `<div class="title">${emp.title}</div>` : '';
    let childrenIndicator = hasChildren ? `<div class="children-indicator">+</div>` : '';
    return `
        <div class="small-card">
            <div class="name">${emp.name}</div>
            ${titleHtml}
            ${childrenIndicator}
        </div>
    `;
}

function createFullCardHtml(emp) {
    let avatarContent;
    if (emp.photoUrl) {
        avatarContent = `<img src="${emp.photoUrl}" alt="${emp.name}" class="avatar">`;
    } else {
        const initials = emp.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
        avatarContent = `<div class="avatar">${initials}</div>`;
    }

    const locationHtml = emp.location ? `
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" 
             stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
        </svg>
        ${emp.location}
    ` : '';

    // ✅ NEW: Email HTML block
    const emailHtml = emp.email ? `
        <div class="email-container">
            <svg class="email-icon" viewBox="0 0 24 24" fill="none" 
                 stroke="currentColor" stroke-width="2" 
                 stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2"></rect>
                <polyline points="2,4 12,13 22,4"></polyline>
            </svg>
            <a class="email-address" 
               href="mailto:${emp.email}" 
               title="${emp.email}"
               onclick="event.stopPropagation()">
                ${emp.email}
            </a>
        </div>
    ` : '';

    return `
        <div class="card">
            ${avatarContent}
            <div class="details">
                <div class="name">${emp.name}</div>
                <div class="title">${emp.title || ''}</div>
                <div class="location">${locationHtml}</div>
                ${emailHtml}
            </div>
        </div>
    `;
}

function renderChart() {
    const container = document.getElementById('chart-container');
    container.innerHTML = '';

    if (roots.length === 0) {
        container.innerHTML = '<p>No organizational data available.</p>';
        return;
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'tree-wrapper';

    if (currentLayout === 'vertical') {
        const expandedRoots = [];
        const unexpandedRoots = [];
        roots.forEach(root => {
            if (expandedNodes.has(root.name)) {
                expandedRoots.push(root);
            } else {
                unexpandedRoots.push(root);
            }
        });

        // Expanded roots
        expandedRoots.sort((a, b) => a.name.localeCompare(b.name)).forEach(root => {
            wrapper.appendChild(renderNode(root));
        });

        // Unexpanded stack next
        if (unexpandedRoots.length > 0) {
            unexpandedRoots.sort((a, b) => a.name.localeCompare(b.name));

            const stackWrapper = document.createElement('div');
            stackWrapper.className = 'tree-node flex-stack-node';

            const stackContent = document.createElement('div');
            stackContent.className = 'node-stack';

            unexpandedRoots.forEach(root => {
                const contentDiv = document.createElement('div');
                contentDiv.className = 'node-content';
                contentDiv.dataset.name = root.name;
                contentDiv.innerHTML = createSmallCardHtml(root, hierarchy[root.name] && hierarchy[root.name].length > 0);
                contentDiv.onclick = (e) => {
                    e.stopPropagation();
                    window.toggleFocus(root.name);
                };
                stackContent.appendChild(contentDiv);
            });

            stackWrapper.appendChild(stackContent);
            wrapper.appendChild(stackWrapper);
        }
    } else {
        const sortedRoots = [...roots].sort((a, b) => {
            const aExpanded = expandedNodes.has(a.name) ? -1 : 1;
            const bExpanded = expandedNodes.has(b.name) ? -1 : 1;
            if (aExpanded === bExpanded) {
                return a.name.localeCompare(b.name);
            }
            return aExpanded - bExpanded;
        });

        sortedRoots.forEach(root => {
            wrapper.appendChild(renderNode(root));
        });
    }

    container.appendChild(wrapper);
}

function renderNode(emp) {
    const isExpanded = expandedNodes.has(emp.name);
    const children = hierarchy[emp.name] || [];
    const hasChildren = children.length > 0;

    const nodeWrapper = document.createElement('div');
    nodeWrapper.className = 'tree-node';

    const contentDiv = document.createElement('div');
    contentDiv.className = 'node-content';
    contentDiv.dataset.name = emp.name;
    if (isExpanded) {
        contentDiv.classList.add('expanded');
    }
    if (hasChildren) {
        contentDiv.classList.add('has-children');
    }

    contentDiv.onclick = (e) => {
        e.stopPropagation();
        window.toggleFocus(emp.name);
    };

    if (isExpanded) {
        contentDiv.innerHTML = createFullCardHtml(emp);
    } else {
        contentDiv.innerHTML = createSmallCardHtml(emp, hasChildren);
    }

    nodeWrapper.appendChild(contentDiv);

    if (isExpanded && hasChildren) {
        const childrenWrapper = document.createElement('div');
        childrenWrapper.className = 'node-children';

        if (currentLayout === 'vertical') {
            const expandedChildren = [];
            const unexpandedChildren = [];
            children.forEach(child => {
                if (expandedNodes.has(child.name)) {
                    expandedChildren.push(child);
                } else {
                    unexpandedChildren.push(child);
                }
            });

            // Expanded first
            expandedChildren.sort((a, b) => a.name.localeCompare(b.name)).forEach(child => {
                childrenWrapper.appendChild(renderNode(child));
            });

            // Unexpanded stack next
            if (unexpandedChildren.length > 0) {
                unexpandedChildren.sort((a, b) => a.name.localeCompare(b.name));

                const stackWrapper = document.createElement('div');
                stackWrapper.className = 'tree-node flex-stack-node';

                const stackContent = document.createElement('div');
                stackContent.className = 'node-stack';

                unexpandedChildren.forEach(child => {
                    const stackItem = document.createElement('div');
                    stackItem.className = 'node-content';
                    stackItem.dataset.name = child.name;
                    stackItem.innerHTML = createSmallCardHtml(child, hierarchy[child.name] && hierarchy[child.name].length > 0);
                    stackItem.onclick = (e) => {
                        e.stopPropagation();
                        window.toggleFocus(child.name);
                    };
                    stackContent.appendChild(stackItem);
                });

                stackWrapper.appendChild(stackContent);
                childrenWrapper.appendChild(stackWrapper);
            }
        } else {
            const sortedChildren = [...children].sort((a, b) => {
                const aExpanded = expandedNodes.has(a.name) ? -1 : 1;
                const bExpanded = expandedNodes.has(b.name) ? -1 : 1;
                if (aExpanded === bExpanded) {
                    return a.name.localeCompare(b.name);
                }
                return aExpanded - bExpanded;
            });

            sortedChildren.forEach(child => {
                childrenWrapper.appendChild(renderNode(child));
            });
        }

        nodeWrapper.appendChild(childrenWrapper);
    }

    return nodeWrapper;
}

// --- Search Implementation ---
function initSearch() {
    const searchInput = document.getElementById('org-search');
    const searchResults = document.getElementById('search-results');
    
    if (!searchInput || !searchResults) return;

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        searchResults.innerHTML = '';
        
        if (!query || query.length < 2) {
            searchResults.classList.add('hidden');
            return;
        }
        
        // Existing filter — replace with this
        let matches = globalEmployees.filter(emp => {
            return (emp.name     && emp.name.toLowerCase().includes(query))     ||
                   (emp.title    && emp.title.toLowerCase().includes(query))    ||
                   (emp.location && emp.location.toLowerCase().includes(query)) ||
                   (emp.email    && emp.email.toLowerCase().includes(query));   // ✅ NEW
        });
        
        // Sort name matches first
        matches.sort((a, b) => {
            const aNameMatch = a.name && a.name.toLowerCase().includes(query);
            const bNameMatch = b.name && b.name.toLowerCase().includes(query);
            if (aNameMatch && !bNameMatch) return -1;
            if (!aNameMatch && bNameMatch) return 1;
            return 0;
        });
        
        // Limit results to prevent massive DOM
        matches = matches.slice(0, 15);
        
        if (matches.length > 0) {
            searchResults.classList.remove('hidden');
            matches.forEach(emp => {
                const isTitleMatch = !(emp.name && emp.name.toLowerCase().includes(query)) && (emp.title && emp.title.toLowerCase().includes(query));
                const isLocMatch = !(emp.name && emp.name.toLowerCase().includes(query)) && !isTitleMatch && (emp.location && emp.location.toLowerCase().includes(query));
                const isEmailMatch = !(emp.name && emp.name.toLowerCase().includes(query)) && !isTitleMatch && !isLocMatch && 
                     (emp.email && emp.email.toLowerCase().includes(query)); // ✅ NEW

                let prefix = '';
                if (isTitleMatch) prefix = 'title: ';
                else if (isLocMatch) prefix = 'location: ';
                else if (isEmailMatch) prefix = 'email: ';   // ✅ NEW
                else prefix = 'name: ';
                
                const div = document.createElement('div');
                div.className = 'search-result-item';
                div.innerHTML = `
                    <div class="search-result-name"><span style="color:#2563eb; font-weight:normal; font-size: 0.8rem; text-transform:uppercase; margin-right: 4px;">${prefix}</span>${emp.name}</div>
                    <div class="search-result-meta">${emp.title || ''} ${emp.location ? '- ' + emp.location : ''}</div>
                `;
                
                div.onclick = () => {
                    searchInput.value = '';
                    searchResults.classList.add('hidden');
                    
                    // Drill down: expand all parents
                    let current = emp.reportsTo;
                    while (current && namesDict[current]) {
                        expandedNodes.add(current);
                        current = namesDict[current].reportsTo;
                    }
                    
                    renderChart();
                    
                    // Wait for render, then scroll to the element
                    setTimeout(() => {
                        const targetNode = document.querySelector(`[data-name="${emp.name.replace(/"/g, '\\"')}"]`);
                        if (targetNode) {
                            targetNode.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            targetNode.classList.add('highlight-node');
                            setTimeout(() => { targetNode.classList.remove('highlight-node'); }, 4500);
                        }
                    }, 150);
                };
                
                searchResults.appendChild(div);
            });
        } else {
            searchResults.classList.add('hidden');
        }
    });

    document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !searchResults.contains(e.target)) {
            searchResults.classList.add('hidden');
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initSearch();
});
