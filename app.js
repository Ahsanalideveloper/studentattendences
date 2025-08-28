// Supabase config
const supabaseUrl = 'https://cpwywcuqygvyshtfelcp.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNwd3l3Y3VxeWd2eXNodGZlbGNwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI5NDA5MzksImV4cCI6MjA2ODUxNjkzOX0.8Yu26CNBzAHUDa55rwl-JwSpayBdJgzeR4VrDyFuyjg'
const client = supabase.createClient(supabaseUrl, supabaseKey)

// DOM refs
const notification = document.getElementById('notification');
const uploadedImage = document.getElementById('uploaded-image');
const imageUpload = document.getElementById('image-upload');
const fileInput = document.getElementById('file-input');
const currentYear = document.getElementById('current-year');
currentYear.textContent = new Date().getFullYear();

// Utility: show notification
function showNotification(msg, isError = false) {
  notification.textContent = msg;
  notification.classList.toggle('error', isError);
  notification.style.display = 'block';
  setTimeout(() => { notification.style.display = 'none'; }, 3000);
}

// update date fields & header date
function updateDate() {
  const now = new Date();
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('current-date').textContent = now.toLocaleDateString('en-US', options);
  const today = now.toISOString().split('T')[0];
  const attendanceDate = document.getElementById('attendance-date');
  const reportFrom = document.getElementById('report-from');
  const reportTo = document.getElementById('report-to');
  if (attendanceDate) attendanceDate.value = today;
  if (reportFrom && !reportFrom.value) reportFrom.value = today;
  if (reportTo && !reportTo.value) reportTo.value = today;
}
updateDate();

// Tab switching
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(tc => tc.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.tab).classList.add('active');
    if (tab.dataset.tab === 'dashboard') fetchTodayStats();
  });
});

// Image upload UI
imageUpload.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', function() {
  const file = this.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    uploadedImage.src = e.target.result;
    uploadedImage.style.display = 'block';
    imageUpload.querySelector('p').textContent = 'Image selected';
  };
  reader.readAsDataURL(file);
});

// Attendance status button toggle
document.querySelectorAll('.status-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    document.querySelectorAll('.status-btn').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
  });
});

/***********************
 * Register Student
 ***********************
/***********************
 * Register Student (with Regex Validation)
 ***********************/
document.getElementById('submit-btn').addEventListener('click', async () => {
  const name = document.getElementById('full-name').value.trim();
  const roll = document.getElementById('roll-number').value.trim();
  const classVal = document.getElementById('class-select').value;
  const phone = document.getElementById('phone').value.trim();
  const email = document.getElementById('email').value.trim();
  const address = document.getElementById('address').value.trim();


  const nameRegex = /^[A-Za-z\s]{3,50}$/;
  const rollRegex = /^[A-Za-z0-9\-]{2,20}$/;
  const phoneRegex = /^(?:\+92|0)?3[0-9]{9}$/; 
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const addressRegex = /^.{10,200}$/; 


  if (!name || !roll || !classVal) {
    showNotification('Please fill all required fields', true);
    return;
  }


  if (!nameRegex.test(name)) {
    showNotification('Invalid Name (letters & spaces only, 3-50 chars)', true);
    return;
  }
  if (!rollRegex.test(roll)) {
    showNotification('Invalid Roll Number (2-20 letters/numbers)', true);
    return;
  }
  if (phone && !phoneRegex.test(phone)) {
    showNotification('Invalid Phone Number (e.g. 03XXXXXXXXX)', true);
    return;
  }
  if (email && !emailRegex.test(email)) {
    showNotification('Invalid Email Address', true);
    return;
  }
  if (address && !addressRegex.test(address)) {
    showNotification('Address must be at least 10 characters long', true);
    return;
  }

  try {
    showNotification('Registering student...');
    let photoUrl = null;
    const file = fileInput.files[0];
    if (file) {
      const filePath = `photos/${Date.now()}_${file.name}`;
      const { error: uploadError } = await client.storage.from('student-photos').upload(filePath, file, { upsert: false });
      if (uploadError) {
        console.error(uploadError);
        showNotification('Image upload failed: ' + uploadError.message, true);
        return;
      }
      const { data: publicData } = client.storage.from('student-photos').getPublicUrl(filePath);
      photoUrl = publicData.publicUrl || null;
    }

    const { error } = await client.from('studentsapp').insert([
      { full_name: name, roll_number: roll, class_name: classVal, phone, email, address, photo_url: photoUrl }
    ]);

    if (error) {
      console.error('Insert error:', error);
      showNotification('Error registering student: ' + error.message, true);
    } else {
      showNotification(`Student ${name} registered successfully!`);
      document.getElementById('full-name').value = '';
      document.getElementById('roll-number').value = '';
      document.getElementById('class-select').value = '';
      document.getElementById('phone').value = '';
      document.getElementById('email').value = '';
      document.getElementById('address').value = '';
      uploadedImage.style.display = 'none';
      imageUpload.querySelector('p').textContent = 'Click to upload student photo';
    }
  } catch (err) {
    console.error(err);
    showNotification('Error registering student', true);
  }
});


/***********************
 * Search Student
 ***********************/
document.getElementById('search-btn').addEventListener('click', async () => {
  const rollNumber = document.getElementById('search-roll').value.trim();
  if (!rollNumber) { showNotification('Please enter a roll number', true); return; }

  try {
    showNotification('Searching for student...');
    const { data, error } = await client.from('studentsapp').select('*').eq('roll_number', rollNumber).single();
    if (error || !data) {
      showNotification('Student not found', true);
      return;
    }
    document.getElementById('result-name').textContent = data.full_name;
    document.getElementById('result-roll').textContent = data.roll_number;
    document.getElementById('result-class').textContent = data.class_name;
    document.getElementById('result-image').src = data.photo_url || 'https://via.placeholder.com/80';
    document.getElementById('attendance-result').style.display = 'block';
    showNotification('Student found successfully!');
  } catch (err) {
    console.error(err);
    showNotification('Error searching student', true);
  }
});

/***********************
 * Save Attendance
 ***********************/
document.getElementById('save-attendance').addEventListener('click', async () => {
  const selectedStatusBtn = document.querySelector('.status-btn.active');
  const date = document.getElementById('attendance-date').value;
  const rollNumber = document.getElementById('search-roll').value.trim();

  if (!date) { showNotification('Please select a date', true); return; }
  if (!selectedStatusBtn) { showNotification('Please select attendance status', true); return; }
  if (!rollNumber) { showNotification('Please search for a student first', true); return; }

  const status = selectedStatusBtn.dataset.status;

  try {
    showNotification('Saving attendance...');
    const { data: exists } = await client.from('attendance').select('*').eq('roll_number', rollNumber).eq('date', date).limit(1).maybeSingle();
    if (exists && exists.id) {
      const { error: updateError } = await client.from('attendance').update({ status }).eq('id', exists.id);
      if (updateError) throw updateError;
    } else {
      const { error } = await client.from('attendance').insert([{ roll_number: rollNumber, date, status }]);
      if (error) throw error;
    }
    showNotification(`Attendance marked as ${status.toUpperCase()}!`);
    document.getElementById('attendance-result').style.display = 'none';
    document.getElementById('search-roll').value = '';
    document.querySelectorAll('.status-btn').forEach(b => b.classList.remove('active'));
    fetchTodayStats();
    prependActivity({ roll: rollNumber, status, time: new Date().toLocaleString() });
  } catch (err) {
    console.error(err);
    showNotification('Error saving attendance', true);
  }
});

/***********************
 * Generate Report
 ***********************/
document.getElementById('generate-report').addEventListener('click', async () => {
  const fromDate = document.getElementById('report-from').value;
  const toDate = document.getElementById('report-to').value;
  const cls = document.getElementById('report-class').value;
  const format = document.getElementById('report-format').value;

  if (!fromDate || !toDate) { showNotification('Select from and to dates', true); return; }
  try {
    showNotification('Fetching report...');
    const { data: attendanceData, error: attErr } = await client.from('attendance').select('*').gte('date', fromDate).lte('date', toDate).order('date', { ascending: false });
    if (attErr) throw attErr;
    const rolls = Array.from(new Set(attendanceData.map(a => a.roll_number))).filter(Boolean);
    let studentsMap = {};
    if (rolls.length) {
      const { data: students } = await client.from('studentsapp').select('*').in('roll_number', rolls);
      (students || []).forEach(s => studentsMap[s.roll_number] = s);
    }
    let filtered = attendanceData.map(a => ({
      date: a.date,
      roll: a.roll_number,
      status: a.status,
      student_name: (studentsMap[a.roll_number] || {}).full_name || 'N/A',
      class_name: (studentsMap[a.roll_number] || {}).class_name || 'N/A'
    }));
    if (cls) filtered = filtered.filter(r => r.class_name === cls);
    renderReportTable(filtered);
    const reportsList = document.getElementById('reports-list');
    const now = new Date();
    const li = document.createElement('li');
    li.className = 'activity-item';
    li.innerHTML = `<i class="fas fa-file-alt" style="color:#3498db;"></i>
                    <div><strong>Attendance Report (${format.toUpperCase()})</strong>
                    <div class="activity-time">Generated on ${now.toLocaleString()}</div></div>`;
    reportsList.prepend(li);
    showNotification('Report generated!');
  } catch (err) {
    console.error(err);
    showNotification('Error generating report', true);
  }
});

// render report table
function renderReportTable(rows) {
  const out = document.getElementById('report-output');
  if (!rows || rows.length === 0) {
    out.innerHTML = '<p>No records for selected period.</p>';
    return;
  }
  let html = '<table class="report-table"><thead><tr><th>Date</th><th>Roll</th><th>Name</th><th>Class</th><th>Status</th></tr></thead><tbody>';
  rows.forEach(r => {
    html += `<tr><td>${r.date}</td><td>${r.roll}</td><td>${escapeHtml(r.student_name)}</td><td>${escapeHtml(r.class_name)}</td><td>${escapeHtml(r.status)}</td></tr>`;
  });
  html += '</tbody></table>';
  out.innerHTML = html;
}
function escapeHtml(text='') { return String(text).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }

/***********************
 * Dashboard Stats
 ***********************/
async function fetchTodayStats() {
  try {
    const today = new Date().toISOString().split('T')[0];
    const { data: attendanceToday } = await client.from('attendance').select('*').eq('date', today);

    // unique roll numbers
    const rolls = Array.from(new Set((attendanceToday || []).map(a => a.roll_number)));
    let studentsMap = {};
    if (rolls.length) {
      const { data: students } = await client.from('studentsapp').select('roll_number, full_name, photo_url').in('roll_number', rolls);
      (students || []).forEach(s => { studentsMap[s.roll_number] = s; });
    }

    // stats
    const present = attendanceToday.filter(a => a.status === 'present').length;
    const absent = attendanceToday.filter(a => a.status === 'absent').length;
    const late = attendanceToday.filter(a => a.status === 'late').length;
    const totalMarked = attendanceToday.length || 0;
    document.getElementById('present-count').textContent = present;
    document.getElementById('absent-count').textContent = absent;
    document.getElementById('late-count').textContent = late;
    const overall = totalMarked === 0 ? '0%' : Math.round((present / totalMarked) * 100) + '%';
    document.getElementById('overall-attendance').textContent = overall;

    // recent activity list
    const recentList = document.getElementById('recent-activity-list');
    recentList.innerHTML = '';
    const recent = (attendanceToday || []).slice(-8).reverse();
    recent.forEach(a => {
      const student = studentsMap[a.roll_number] || {};
      const li = document.createElement('li');
      li.className =
        'activity-item ' +
        (a.status === 'present'
          ? 'present-activity'
          : a.status === 'absent'
          ? 'absent-activity'
          : a.status === 'late'
          ? 'late-activity'
          : 'leave-activity');
      li.innerHTML = `
        <img src="${student.photo_url || 'https://via.placeholder.com/40'}" alt="photo">
        <div>
          <strong>${student.full_name || 'Unknown'} (${a.roll_number})</strong> marked as ${a.status}
          <div class="activity-time">${new Date(a.created_at).toLocaleString()}</div>
        </div>
        <div class="actions">
          <button onclick="editAttendance(${a.id}, '${a.status}')">✏️ Edit</button>
          <button onclick="deleteAttendance(${a.id})">🗑️ Delete</button>
        </div>`;
      recentList.appendChild(li);
    });
  } catch (err) { console.error(err); }
}

// Add new activity (prepend at top)
async function prependActivity(activity) {
  const { data: student } = await client
    .from('studentsapp')
    .select('full_name, photo_url')
    .eq('roll_number', activity.roll)
    .maybeSingle();

  const recentList = document.getElementById('recent-activity-list');
  const li = document.createElement('li');
  li.className =
    'activity-item ' +
    (activity.status === 'present'
      ? 'present-activity'
      : activity.status === 'absent'
      ? 'absent-activity'
      : activity.status === 'late'
      ? 'late-activity'
      : 'leave-activity');
  li.innerHTML = `
    <img src="${(student && student.photo_url) || 'https://via.placeholder.com/40'}" alt="photo">
    <div>
      <strong>${(student && student.full_name) || 'Unknown'} (${activity.roll})</strong> marked as ${activity.status}
      <div class="activity-time">${activity.time}</div>
    </div>
    <div class="actions">
      <button onclick="editAttendance(${activity.id}, '${activity.status}')">✏️ Edit</button>
      <button onclick="deleteAttendance(${activity.id})">🗑️ Delete</button>
    </div>`;
  recentList.prepend(li);
}

// 🔹 Edit attendance
async function editAttendance(id, oldStatus) {
  const newStatus = prompt(`Current: ${oldStatus}. Enter new status (present/absent/late/leave):`, oldStatus);
  if (!newStatus) return;

  const { error } = await client
    .from('attendance')
    .update({ status: newStatus })
    .eq('id', id);

  if (error) {
    alert("Error updating attendance: " + error.message);
  } else {
    alert("Attendance updated!");
    fetchTodayStats(); // reload list
  }
}

// 🔹 Delete attendance
async function deleteAttendance(id) {
  if (!confirm("Are you sure you want to delete this record?")) return;

  const { error } = await client
    .from('attendance')
    .delete()
    .eq('id', id);

  if (error) {
    alert("Error deleting attendance: " + error.message);
  } else {
    alert("Attendance deleted!");
    fetchTodayStats(); // reload list
  }
}





// init
fetchTodayStats();
document.querySelectorAll('.tab').forEach(t => {
  if (t.dataset.tab === 'search') t.addEventListener('click', () => updateDate());
});
setTimeout(() => showNotification('System loaded successfully!'), 700);
