/* ============================================
   Prof. Michael Boadi Nyamekye — Portfolio JS
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {

  // ---- Navbar scroll effect ----
  const navbar = document.querySelector('.navbar');
  const scrollThreshold = 60;

  function handleScroll() {
    if (window.scrollY > scrollThreshold) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  }
  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  // ---- Mobile hamburger menu ----
  const hamburger = document.querySelector('.hamburger');
  const navLinks = document.querySelector('.nav-links');

  if (hamburger) {
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('active');
      navLinks.classList.toggle('open');
      document.body.style.overflow = navLinks.classList.contains('open') ? 'hidden' : '';
    });

    // Close menu when a link is clicked
    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        hamburger.classList.remove('active');
        navLinks.classList.remove('open');
        document.body.style.overflow = '';
      });
    });
  }

  // ---- Scroll reveal animation ----
  const revealElements = document.querySelectorAll('.reveal');

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  });

  revealElements.forEach(el => revealObserver.observe(el));

  // ---- Video category filtering ----
  const filterBtns = document.querySelectorAll('.filter-btn');
  const videoCards = document.querySelectorAll('.video-card');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Update active state
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const category = btn.dataset.category;

      videoCards.forEach(card => {
        if (category === 'all' || card.dataset.category === category) {
          card.style.display = '';
          requestAnimationFrame(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
          });
        } else {
          card.style.opacity = '0';
          card.style.transform = 'translateY(20px)';
          setTimeout(() => {
            card.style.display = 'none';
          }, 300);
        }
      });
    });
  });

  // ---- Smooth scroll for anchor links ----
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // ---- Counter animation for stats ----
  const statNumbers = document.querySelectorAll('.stat-item h4');

  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const finalText = el.textContent;
        const match = finalText.match(/(\d+)/);
        if (match) {
          const target = parseInt(match[0]);
          const suffix = finalText.replace(match[0], '');
          const prefix = finalText.substring(0, finalText.indexOf(match[0]));
          let current = 0;
          const duration = 1800;
          const step = Math.ceil(target / (duration / 16));

          const timer = setInterval(() => {
            current += step;
            if (current >= target) {
              current = target;
              clearInterval(timer);
            }
            el.textContent = prefix + current + suffix;
          }, 16);
        }
        counterObserver.unobserve(el);
      }
    });
  }, { threshold: 0.5 });

  statNumbers.forEach(el => counterObserver.observe(el));

  // ---- Supabase Configuration ----
  // IMPORTANT: Replace these with your actual Supabase credentials
  const SUPABASE_URL = 'https://emoeqhcotmoveqiuxfjl.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVtb2VxaGNvdG1vdmVxaXV4ZmpsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE4OTMzMzcsImV4cCI6MjA4NzQ2OTMzN30.brS44kck_n4J4bj_NScngRFrz4hOKxQ0-AeKZSil-y8';
  
  const supabaseClient = (typeof supabase !== 'undefined') 
    ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

  // ---- Blog Service (Supabase) ----
  const BlogService = {
    async getPosts() {
      if (!supabaseClient) return this.getSeedData();
      const { data, error } = await supabaseClient
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching posts:', error);
        return [];
      }
      return data;
    },

    async uploadImage(file) {
      if (!supabaseClient) return null;
      
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { data, error } = await supabaseClient.storage
        .from('blog-images')
        .upload(filePath, file);

      if (error) {
        console.error('Upload error:', error);
        return null;
      }

      const { data: { publicUrl } } = supabaseClient.storage
        .from('blog-images')
        .getPublicUrl(filePath);

      return publicUrl;
    },

    async savePost(post, imageFile = null) {
      if (!supabaseClient) return;

      let imageUrl = post.imageUrl;
      if (imageFile) {
        const uploadedUrl = await this.uploadImage(imageFile);
        if (uploadedUrl) imageUrl = uploadedUrl;
      }

      const { data: { user } } = await supabaseClient.auth.getUser();
      
      const postData = {
        title: post.title,
        category: post.category,
        excerpt: post.excerpt,
        content: post.content,
        image_url: imageUrl,
        author_id: user?.id
      };

      if (post.id && post.id.length > 20) { // UUID check
        return await supabaseClient.from('posts').update(postData).eq('id', post.id);
      } else {
        return await supabaseClient.from('posts').insert([postData]);
      }
    },

    async deletePost(id) {
      if (!supabaseClient) return;
      return await supabaseClient.from('posts').delete().eq('id', id);
    },

    getSeedData() {
      return [
        {
          id: '1',
          title: 'The Intersection of Leadership and Faith',
          category: 'Leadership',
          excerpt: 'How spiritual values can drive ethical and impactful leadership in the corporate world.',
          content: 'Full article content here...',
          imageUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=1000',
          date: new Date().toLocaleDateString()
        }
      ];
    }
  };

  // ---- Blog Display Logic (blog.html) ----
  const blogGrid = document.getElementById('blogGrid');
  if (blogGrid) {
    const renderBlog = async (category = 'all') => {
      const posts = await BlogService.getPosts();
      const filtered = category === 'all' ? posts : posts.filter(p => p.category === category);
      
      if (filtered.length === 0) {
        blogGrid.innerHTML = '<div class="loading-state">No posts found.</div>';
        return;
      }

      blogGrid.innerHTML = filtered.map(post => `
        <article class="blog-card reveal visible">
            <div class="blog-image">
                <img src="${post.image_url || post.imageUrl || 'https://via.placeholder.com/600x400'}" alt="${post.title}">
            </div>
            <div class="blog-content">
                <div class="blog-meta">
                    <span>${post.date || new Date(post.created_at).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>${post.category}</span>
                </div>
                <h3>${post.title}</h3>
                <p class="blog-excerpt">${post.excerpt}</p>
                <a href="post.html?id=${post.id}" class="read-more">Read More 
                    <svg viewBox="0 0 24 24" style="width: 16px; height: 16px; fill: currentColor;"><path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/></svg>
                </a>
            </div>
        </article>
      `).join('');
    };

    renderBlog();

    // Blog filtering
    document.querySelectorAll('.blog-filters .filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.blog-filters .filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderBlog(btn.dataset.category);
      });
    });
  }

  // ---- Single Post Display Logic (post.html) ----
  const postContainer = document.getElementById('postContainer');
  if (postContainer) {
    const params = new URLSearchParams(window.location.search);
    const postId = params.get('id');

    if (postId) {
      const renderSinglePost = async () => {
        const posts = await BlogService.getPosts();
        const post = posts.find(p => p.id === postId);

        if (post) {
          document.title = `${post.title} | Prof. Michael Boadi Nyamekye`;
          const metaDesc = document.getElementById('metaDesc');
          if (metaDesc) metaDesc.content = post.excerpt;

          postContainer.innerHTML = `
            <article class="reveal visible">
                <header class="post-header">
                    <div class="post-meta">
                        <span>${post.date || new Date(post.created_at).toLocaleDateString()}</span>
                        <span>•</span>
                        <span>${post.category}</span>
                    </div>
                    <h1 class="post-title">${post.title}</h1>
                </header>

                <img src="${post.image_url || post.imageUrl || 'https://via.placeholder.com/1200x600'}" alt="${post.title}" class="post-featured-image">

                <div class="post-body">
                    ${post.content.split('\n\n').map(p => `<p>${p}</p>`).join('')}
                </div>
          </article>
          `;
        } else {
          postContainer.innerHTML = `<div class="loading-state">Post not found. <a href="blog.html" style="color:var(--accent)">Return to blog</a></div>`;
        }
      };
      renderSinglePost();
    } else {
      window.location.href = 'blog.html';
    }
  }

  // ---- Admin Logic (admin.html) ----
  const adminPostsTable = document.getElementById('adminPostsTable');
  if (adminPostsTable && supabaseClient) {
    const loginOverlay = document.getElementById('loginOverlay');
    const loginForm = document.getElementById('loginForm');
    const loginStatus = document.getElementById('loginStatus');
    const adminUserInfo = document.getElementById('adminUserInfo');
    const userEmail = document.getElementById('userEmail');
    const logoutBtn = document.getElementById('logoutBtn');
    const postModal = document.getElementById('postModal');
    const postForm = document.getElementById('postForm');
    const modalTitle = document.getElementById('modalTitle');
    
    // Auth Check
    const checkAuth = async () => {
      const { data: { session } } = await supabaseClient.auth.getSession();
      if (!session) {
        loginOverlay.classList.add('active');
        adminUserInfo.style.display = 'none';
      } else {
        loginOverlay.classList.remove('active');
        adminUserInfo.style.display = 'flex';
        userEmail.textContent = session.user.email;
        renderAdminTable();
      }
    };

    const renderAdminTable = async () => {
      const posts = await BlogService.getPosts();
      if (posts.length === 0) {
        adminPostsTable.innerHTML = '<tr><td colspan="4" style="text-align:center;">No posts yet.</td></tr>';
        return;
      }
      adminPostsTable.innerHTML = posts.map(post => `
        <tr>
            <td>${post.date || new Date(post.created_at).toLocaleDateString()}</td>
            <td><strong>${post.title}</strong></td>
            <td><span class="section-tag" style="margin:0; font-size: 0.7rem;">${post.category}</span></td>
            <td>
                <div class="action-btns">
                    <button class="action-btn edit" onclick="editPost('${post.id}')">Edit</button>
                    <button class="action-btn delete" onclick="deletePost('${post.id}')">Delete</button>
                </div>
            </td>
        </tr>
      `).join('');
    };

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value;
      const password = document.getElementById('loginPassword').value;
      
      const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
      if (error) {
        loginStatus.textContent = error.message;
      } else {
        checkAuth();
      }
    });

    logoutBtn.addEventListener('click', async () => {
      await supabaseClient.auth.signOut();
      checkAuth();
    });

    window.editPost = async (id) => {
      const posts = await BlogService.getPosts();
      const post = posts.find(p => p.id === id);
      if (post) {
        document.getElementById('postId').value = post.id;
        document.getElementById('title').value = post.title;
        document.getElementById('category').value = post.category;
        document.getElementById('imageUrl').value = post.image_url || post.imageUrl || '';
        document.getElementById('excerpt').value = post.excerpt;
        document.getElementById('content').value = post.content;
        
        modalTitle.textContent = 'Edit Post';
        postModal.classList.add('active');
      }
    };

    window.deletePost = async (id) => {
      if (confirm('Are you sure you want to delete this post?')) {
        await BlogService.deletePost(id);
        renderAdminTable();
      }
    };

    document.getElementById('newPostBtn').addEventListener('click', () => {
      postForm.reset();
      document.getElementById('postId').value = '';
      modalTitle.textContent = 'Create New Post';
      postModal.classList.add('active');
    });

    document.querySelector('.close-modal').addEventListener('click', () => postModal.classList.remove('active'));
    document.querySelector('.cancel-modal').addEventListener('click', () => postModal.classList.remove('active'));

    postForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector('button[type="submit"]');
      const uploadStatus = document.getElementById('uploadStatus');
      const imageFile = document.getElementById('imageFile').files[0];
      
      btn.disabled = true;
      btn.textContent = 'Saving...';
      
      if (imageFile) {
        uploadStatus.style.display = 'block';
        uploadStatus.textContent = 'Uploading image...';
      }

      const postData = {
        id: document.getElementById('postId').value,
        title: document.getElementById('title').value,
        category: document.getElementById('category').value,
        imageUrl: document.getElementById('imageUrl').value,
        excerpt: document.getElementById('excerpt').value,
        content: document.getElementById('content').value
      };

      const result = await BlogService.savePost(postData, imageFile);
      
      if (result && result.error) {
        alert('Error saving post: ' + result.error.message);
      } else {
        postModal.classList.remove('active');
        renderAdminTable();
        postForm.reset();
      }
      
      btn.disabled = false;
      btn.textContent = 'Save Post';
      uploadStatus.style.display = 'none';
    });

    checkAuth();
  } else if (adminPostsTable) {
    adminPostsTable.innerHTML = `<tr><td colspan="4" style="text-align:center;">Supabase is not configured. Please add your URL and Key to script.js.</td></tr>`;
  }

  // ---- Active nav link based on current page ----
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage ||
        (currentPage === '' && href === 'index.html') ||
        (currentPage === 'index.html' && href === 'index.html')) {
      link.classList.add('active');
    }
  });

});
