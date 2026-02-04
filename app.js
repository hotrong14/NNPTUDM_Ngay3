// API Configuration
const API_BASE_URL = 'https://api.escuelajs.co/api/v1/products';
const API_CATEGORIES_URL = 'https://api.escuelajs.co/api/v1/categories';

// Global State
let allProducts = [];
let filteredProducts = [];
let allCategories = [];
let currentPage = 1;
let itemsPerPage = 10;
let sortColumn = null;
let sortDirection = 'asc';
let currentProduct = null;

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

async function initializeApp() {
    await fetchCategories();
    await fetchProducts();
    setupEventListeners();
    populateCategorySelect('createCategory');  // Populate cho Create
    renderTable();
}

// Fetch categories
async function fetchCategories() {
    try {
        const response = await fetch(API_CATEGORIES_URL);
        if (!response.ok) throw new Error('Failed to fetch categories');
        allCategories = await response.json();
        console.log('Categories loaded:', allCategories.length);
    } catch (error) {
        console.error('Error fetching categories:', error);
        showError('Không thể tải danh mục. Dropdown danh mục tạm thời không khả dụng.');
    }
}

// Populate dropdown cho cả Create và Edit (dùng chung hàm)
function populateCategorySelect(selectId) {
    const select = document.getElementById(selectId);
    if (!select) return;

    select.innerHTML = '<option value="">Chọn danh mục...</option>';

    allCategories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.id;
        option.textContent = cat.name;
        select.appendChild(option);
    });
}

// Fetch products
async function fetchProducts() {
    try {
        const response = await fetch(API_BASE_URL);
        if (!response.ok) throw new Error('Failed to fetch products');
        allProducts = await response.json();
        filteredProducts = [...allProducts];
        console.log('Products loaded:', allProducts.length);
    } catch (error) {
        console.error('Error fetching products:', error);
        showError('Không thể tải dữ liệu sản phẩm. Vui lòng thử lại sau.');
    }
}

// Setup event listeners
function setupEventListeners() {
    document.getElementById('searchInput').addEventListener('input', handleSearch);
    document.getElementById('itemsPerPage').addEventListener('change', handleItemsPerPageChange);
    document.querySelectorAll('.sort-icon').forEach(icon => icon.addEventListener('click', handleSort));
    document.getElementById('exportBtn').addEventListener('click', exportToCSV);
    document.getElementById('createBtn').addEventListener('click', openCreateModal);
    document.getElementById('editBtn').addEventListener('click', openEditModal);
    document.getElementById('saveEditBtn').addEventListener('click', saveEdit);
    document.getElementById('saveCreateBtn').addEventListener('click', saveCreate);
}

// Handle search
function handleSearch(e) {
    const searchTerm = e.target.value.toLowerCase().trim();
    filteredProducts = searchTerm === ''
        ? [...allProducts]
        : allProducts.filter(p => p.title.toLowerCase().includes(searchTerm));
    currentPage = 1;
    renderTable();
}

// Handle items per page
function handleItemsPerPageChange(e) {
    itemsPerPage = parseInt(e.target.value);
    currentPage = 1;
    renderTable();
}

// Handle sort
function handleSort(e) {
    const column = e.target.dataset.column;
    if (sortColumn === column) {
        sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        sortColumn = column;
        sortDirection = 'asc';
    }

    document.querySelectorAll('.sort-icon').forEach(icon => {
        icon.className = 'bi bi-arrow-down-up sort-icon';
    });
    e.target.className = sortDirection === 'asc'
        ? 'bi bi-sort-up sort-icon active'
        : 'bi bi-sort-down sort-icon active';

    filteredProducts.sort((a, b) => {
        let aVal = column === 'price' ? parseFloat(a[column]) : (a[column] || '').toString().toLowerCase();
        let bVal = column === 'price' ? parseFloat(b[column]) : (b[column] || '').toString().toLowerCase();
        return sortDirection === 'asc' ? (aVal > bVal ? 1 : -1) : (aVal < bVal ? 1 : -1);
    });

    renderTable();
}

// Render table (giữ nguyên)
function renderTable() {
    const tbody = document.getElementById('productTableBody');
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const pageProducts = filteredProducts.slice(start, end);

    if (pageProducts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-5">Không tìm thấy sản phẩm</td></tr>';
        updatePagination();
        updateItemsInfo();
        return;
    }

    tbody.innerHTML = pageProducts.map(product => {
        const imageUrl = Array.isArray(product.images) && product.images.length > 0
            ? product.images[0].replace(/[\[\]"]/g, '')
            : 'https://via.placeholder.com/60';
        const categoryName = product.category?.name || 'N/A';

        return `
            <tr onclick="showProductDetail(${product.id})" 
                data-bs-toggle="tooltip" data-bs-placement="top" 
                title="${escapeHtml(product.description || 'No description')}">
                <td class="ps-4">${product.id}</td>
                <td>${escapeHtml(product.title)}</td>
                <td class="text-success fw-bold">$${product.price}</td>
                <td><span class="badge bg-info badge-category">${escapeHtml(categoryName)}</span></td>
                <td><img src="${imageUrl}" alt="${escapeHtml(product.title)}" class="product-image" onerror="this.src='https://via.placeholder.com/60'"></td>
            </tr>
        `;
    }).join('');

    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.forEach(el => new bootstrap.Tooltip(el));

    updatePagination();
    updateItemsInfo();
}

// Show detail (giữ nguyên)
function showProductDetail(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;

    currentProduct = product;

    const imageUrl = Array.isArray(product.images) && product.images.length > 0
        ? product.images[0].replace(/[\[\]"]/g, '')
        : 'https://via.placeholder.com/300';

    document.getElementById('detailId').textContent = product.id;
    document.getElementById('detailTitle').textContent = product.title;
    document.getElementById('detailPrice').textContent = '$' + product.price;
    document.getElementById('detailCategory').textContent = product.category?.name || 'N/A';
    document.getElementById('detailDescription').textContent = product.description || 'No description available';
    document.getElementById('detailImage').src = imageUrl;

    new bootstrap.Modal(document.getElementById('detailModal')).show();
}

// Open edit modal - Populate dropdown và set giá trị hiện tại
function openEditModal() {
    if (!currentProduct) return;

    document.getElementById('editId').value = currentProduct.id;
    document.getElementById('editTitle').value = currentProduct.title;
    document.getElementById('editPrice').value = currentProduct.price;
    document.getElementById('editDescription').value = currentProduct.description || '';

    const images = Array.isArray(currentProduct.images)
        ? currentProduct.images.map(img => img.replace(/[\[\]"]/g, '')).join(', ')
        : '';
    document.getElementById('editImages').value = images;

    // Populate dropdown Edit (nếu chưa có options)
    if (document.getElementById('editCategory').options.length <= 1) {
        populateCategorySelect('editCategory');
    }

    // Set giá trị danh mục hiện tại
    const currentCatId = currentProduct.category?.id;
    document.getElementById('editCategory').value = currentCatId || '';

    bootstrap.Modal.getInstance(document.getElementById('detailModal'))?.hide();
    new bootstrap.Modal(document.getElementById('editModal')).show();
}

// Save edit - Lấy categoryId từ select
async function saveEdit() {
    const id = document.getElementById('editId').value;
    const title = document.getElementById('editTitle').value.trim();
    const price = parseFloat(document.getElementById('editPrice').value);
    const description = document.getElementById('editDescription').value.trim();

    const categorySelect = document.getElementById('editCategory');
    const categoryId = parseInt(categorySelect.value);

    if (!categoryId || isNaN(categoryId)) {
        showError('Vui lòng chọn danh mục!');
        return;
    }

    const images = document.getElementById('editImages').value
        .split(',')
        .map(img => img.trim())
        .filter(img => img);

    const updateData = { title, price, description, categoryId, images };

    try {
        const response = await fetch(`${API_BASE_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updateData)
        });

        if (!response.ok) throw new Error('Failed to update product');

        const updated = await response.json();

        const idxAll = allProducts.findIndex(p => p.id == id);
        if (idxAll !== -1) allProducts[idxAll] = updated;

        const idxFiltered = filteredProducts.findIndex(p => p.id == id);
        if (idxFiltered !== -1) filteredProducts[idxFiltered] = updated;

        renderTable();
        bootstrap.Modal.getInstance(document.getElementById('editModal')).hide();
        showSuccess('Cập nhật sản phẩm thành công!');

    } catch (error) {
        console.error('Error updating:', error);
        showError('Không thể cập nhật sản phẩm.');
    }
}

// Open create modal
function openCreateModal() {
    document.getElementById('createForm').reset();
    document.getElementById('createCategory').value = '';
    new bootstrap.Modal(document.getElementById('createModal')).show();
}

// Save create (giữ nguyên như trước)
async function saveCreate() {
    const title = document.getElementById('createTitle').value.trim();
    const price = parseFloat(document.getElementById('createPrice').value);
    const description = document.getElementById('createDescription').value.trim();

    const categorySelect = document.getElementById('createCategory');
    const categoryId = parseInt(categorySelect.value);

    if (!categoryId || isNaN(categoryId)) {
        showError('Vui lòng chọn danh mục!');
        return;
    }

    const imagesInput = document.getElementById('createImages').value.trim();
    const images = imagesInput
        ? imagesInput.split(',').map(img => img.trim()).filter(img => img)
        : [];

    if (images.length === 0) {
        showError('Vui lòng nhập ít nhất một URL ảnh!');
        return;
    }

    const createData = { title, price, description, categoryId, images };

    try {
        const response = await fetch(API_BASE_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(createData)
        });

        if (!response.ok) throw new Error('Failed to create product');

        const newProduct = await response.json();

        allProducts.unshift(newProduct);
        filteredProducts.unshift(newProduct);

        currentPage = 1;
        renderTable();

        bootstrap.Modal.getInstance(document.getElementById('createModal')).hide();
        showSuccess('Tạo sản phẩm mới thành công!');

        document.getElementById('createForm').reset();
        categorySelect.value = '';

    } catch (error) {
        console.error('Error creating:', error);
        showError('Không thể tạo sản phẩm.');
    }
}

// Các hàm pagination, export, utils giữ nguyên (copy từ phiên bản trước nếu cần)
function updatePagination() {
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
    const pagination = document.getElementById('pagination');

    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }

    let html = `
        <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="changePage(${currentPage - 1}); return false;">Trước</a>
        </li>
    `;

    const maxVisible = 5;
    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);

    if (end - start < maxVisible - 1) start = Math.max(1, end - maxVisible + 1);

    for (let i = start; i <= end; i++) {
        html += `
            <li class="page-item ${i === currentPage ? 'active' : ''}">
                <a class="page-link" href="#" onclick="changePage(${i}); return false;">${i}</a>
            </li>
        `;
    }

    html += `
        <li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="changePage(${currentPage + 1}); return false;">Sau</a>
        </li>
    `;

    pagination.innerHTML = html;
}

function changePage(page) {
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
    if (page < 1 || page > totalPages) return;
    currentPage = page;
    renderTable();
}

function updateItemsInfo() {
    const start = (currentPage - 1) * itemsPerPage + 1;
    const end = Math.min(currentPage * itemsPerPage, filteredProducts.length);
    const total = filteredProducts.length;
    document.getElementById('itemsInfo').textContent =
        `Hiển thị ${start}-${end} trong tổng số ${total} sản phẩm`;
}

function exportToCSV() {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const pageProducts = filteredProducts.slice(start, end);

    if (pageProducts.length === 0) {
        showError('Không có dữ liệu để export!');
        return;
    }

    let csv = 'ID,Title,Price,Category,Image URL,Description\n';

    pageProducts.forEach(p => {
        const img = Array.isArray(p.images) && p.images.length > 0
            ? p.images[0].replace(/[\[\]"]/g, '') : '';
        const cat = p.category?.name || '';
        const desc = (p.description || '').replace(/"/g, '""');
        const title = p.title.replace(/"/g, '""');

        csv += `${p.id},"${title}",${p.price},"${cat}","${img}","${desc}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `products_page_${currentPage}.csv`;
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showSuccess('Export CSV thành công!');
}

function escapeHtml(text) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return (text || '').toString().replace(/[&<>"']/g, m => map[m]);
}

function showSuccess(message) {
    alert(message);
}

function showError(message) {
    alert(message);
}