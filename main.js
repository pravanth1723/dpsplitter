  let users = [];
  let organizer = '';
  let splitTitle = '';
  let expenses = [];
  let userOwes = {};
  let spentByEntries = [];

  function showOrganizerRadios() {
    const usersInput = document.getElementById('usernames').value.trim();
    users = usersInput.split('\n').map(u => u.trim()).filter(Boolean);
    const radios = document.getElementById('organizerRadios');
    radios.innerHTML = '';
    users.forEach((name,i) => {
      const id = `org_${i}`;
      radios.innerHTML += `<label><input type="radio" name="organizer" value="${name}" required id="${id}"> ${name}</label>`;
    });
    renderSpentBySelect();
  }
  function renderSpentBySelect() {
    const select = document.getElementById('spentBySelect');
    if (!select) return;
    select.innerHTML = '<option value="">Choose person</option>';
    users.forEach(u => select.innerHTML += `<option value="${u}">${u}</option>`);
  }
  document.getElementById('usernames').addEventListener('input', showOrganizerRadios);

  document.getElementById('setupForm').addEventListener('submit', function(e){
    e.preventDefault();
    splitTitle = document.getElementById('splitTitle').value.trim();
    users = document.getElementById('usernames').value.split('\n').map(u=>u.trim()).filter(Boolean);
    organizer = document.querySelector('input[name="organizer"]:checked')?.value;
    if(!splitTitle || users.length<2 || !organizer) {
      alert("Please provide Title, at least two persons, and select Organizer.");
      return;
    }
    gotoStep(2);
    renderExpenseUserChecklist();
    renderExpenseList();
    renderSpentBySelect();
  });

  function renderExpenseUserChecklist() {
    const chk = document.getElementById('expenseUsersChecklist');
    chk.innerHTML = '';
    users.forEach((u,i)=>{
      const id = `expuser_${i}`;
      chk.innerHTML +=
        `<label><input type="checkbox" name="expenseUsers" value="${u}" id="${id}"> ${u}</label>`;
    });
  }

  document.getElementById('addSpentBtn').addEventListener('click', function(){
    const select = document.getElementById('spentBySelect');
    const amt = parseFloat(document.getElementById('amountSpentInput').value);
    const who = select.value;
    if(!who) return alert('Please select a person who paid.');
    if(isNaN(amt) || amt <= 0) return alert('Amount should be positive.');
    spentByEntries.push({ user: who, amount: amt });
    renderSpentByList();
    select.value = '';
    document.getElementById('amountSpentInput').value = '0';
  });
  function renderSpentByList() {
    const list = document.getElementById('spentByList');
    if (!spentByEntries.length) {
      list.innerHTML = '<span style="color:#888">No paid by entries yet.</span>';
      return;
    }
    list.innerHTML = '<b>Paid by:</b> ' + spentByEntries.map((e,i)=>
      `<span style="display:inline-block;background:#efe3ff;color:#7a45c2;
      margin: 0 8px 5px 0;padding:2px 8px 2px 7px;border-radius:5px;">
      ${e.user}: ₹${e.amount.toFixed(2)}
      <a href="#" onclick="removeSpentByEntry(${i});return false;" style="color:#952;">✗</a></span>`
    ).join('');
  }
  window.removeSpentByEntry = function(idx){
    spentByEntries.splice(idx, 1);
    renderSpentByList();
  };

  document.getElementById('addExpenseForm').addEventListener('submit', function(e){
    e.preventDefault();
    const title = document.getElementById('expenseTitle').value.trim();
    const selUsers = Array.from(document.querySelectorAll('input[name="expenseUsers"]:checked')).map(cb=>cb.value);
    if(!title || selUsers.length < 1) {
      alert('Expense: Must provide a title and select at least one included person.');
      return;
    }
    if (!spentByEntries.length) {
      alert('Specify at least one "Paid by" entry per expense.');
      return;
    }
    expenses.push({
      title,
      users: selUsers,
      spentBy: [...spentByEntries]
    });
    document.getElementById('expenseTitle').value = '';
    document.querySelectorAll('input[name="expenseUsers"]').forEach(cb=>cb.checked = false);
    spentByEntries = [];
    renderSpentByList();
    renderExpenseUserChecklist();
    renderExpenseList();
  });

  function renderExpenseList() {
    const div = document.getElementById('expenseList');
    div.innerHTML = '';
    if(!expenses.length) return;
    div.innerHTML = `<h3>Added Expenses</h3>
    <div class="table-wrapper">
    <table class="expense-table">
      <tr><th>#</th><th>Title</th><th>For Persons</th><th>Paid by</th></tr>
      ${expenses.map((ex,i)=>`
      <tr>
        <td>${i+1}</td>
        <td>${ex.title}</td>
        <td>${ex.users.join(', ')}</td>
        <td>${ex.spentBy.map(e=>`${e.user}: ₹${parseFloat(e.amount).toFixed(2)}`).join('<br>')}</td>
      </tr>
      `).join('')}
    </table></div>`;
  }

  document.getElementById('finishExpenses').addEventListener('click', function(){
    if(expenses.length===0) {
      alert("Please add at least one expense.");
      return;
    }
    gotoStep(3);
    renderPreview();
  });

  function renderPreview() {
    const div = document.getElementById('previewArea');
    if(!div) return;
    div.innerHTML = '';
    div.innerHTML += `<h3>Title: <b>${htmlEsc(splitTitle)}</b></h3>
      <h4>Organizer: <b>${htmlEsc(organizer)}</b></h4>`;

    div.innerHTML += `<h3>Expenses List</h3><div class="table-wrapper">
      <table class="expense-table">
      <tr>
        <th>#</th>
        <th>Expense Title</th>
        <th>Share Between</th>
        <th>Paid By</th>
      </tr>
      ${expenses.map((ex,i)=>`
        <tr>
          <td>${i+1}</td>
          <td>${htmlEsc(ex.title)}</td>
          <td>${ex.users.map(u=>htmlEsc(u)).join(', ')}</td>
          <td>
            ${ex.spentBy.map(e=>`${htmlEsc(e.user)}: ₹${parseFloat(e.amount).toFixed(2)}`).join('<br>')}
          </td>
        </tr>
      `).join('')}
      </table></div>`;

    // Calculate per-person splits per expense
    div.innerHTML += `<h3>Persons Split With Organizer</h3>`;
    users.forEach(person=>{
      let lines = [];
      let totalShare = 0;
      expenses.forEach((exp, idx)=>{
        if (exp.users.includes(person)) {
          let fullAmt = exp.spentBy.reduce((sum,sb)=>sum + parseFloat(sb.amount),0);
          let split = fullAmt / exp.users.length;
          lines.push(`${lines.length+1}. ${htmlEsc(exp.title)}: ₹${split.toFixed(2)}`);
          totalShare += split;
        }
      });
      // Their "Paid" (might be zero)
      let paid = 0;
      expenses.forEach(exp=> {
        exp.spentBy.filter(sb=>sb.user===person).forEach(sb=> paid+=parseFloat(sb.amount) );
      });
      let owes = totalShare - paid;
      div.innerHTML += `<div class="person-story-section">
        <div class="person-story-title">${htmlEsc(person)}</div>
        <ul class="person-expenses">
        ${lines.length
            ? lines.map(l=>`<li>${l}</li>`).join('\n')
            : `<li style="color:#aaa;">No shared expenses.</li>`}
        </ul>
        <div class="person-pay-summary">
          <b>Total Split:</b> ₹${totalShare.toFixed(2)}<br>
          <b>Paid:</b> ₹${paid.toFixed(2)}<br>
          <b>Difference:</b> <span style="color:${owes>0?'crimson':owes<0?'#2fa84a':'#5a478d'};">
            ${owes===0?'Settled': owes>0?'You owe organizer: ₹'+owes.toFixed(2):'You paid extra: ₹'+(-owes).toFixed(2)}</span>
        </div>
      </div>`;
    });

    // Summary Table
    let userExpenseMatrix = users.map(u => expenses.map(e =>
      e.spentBy.filter(sb=>sb.user===u).reduce((acc, sb)=>acc+parseFloat(sb.amount), 0)
    ));
    let expenseTotals = expenses.map(e => e.spentBy.reduce((s,b)=>s+parseFloat(b.amount), 0));
    let userTotals = userExpenseMatrix.map(row => row.reduce((a,b)=>a+b,0));

    div.innerHTML += `<h3>Expense Details Table</h3>
      <div class="table-wrapper"><table class="summary-table">
      <tr>
        <th>Person</th>
        ${expenses.map((e,i) => `<th>${htmlEsc(e.title)}</th>`).join('')}
        <th>Total</th>
      </tr>
      ${users.map((u,ui) => `
        <tr>
          <td>${htmlEsc(u)}</td>
          ${userExpenseMatrix[ui].map(val=>`<td>${val ? '₹'+val.toFixed(2) : '-'}</td>`).join('')}
          <td class="totals">₹${userTotals[ui].toFixed(2)}</td>
        </tr>
      `).join('')}
      <tr>
        <td class="grand-total-cell">Total</td>
        ${expenseTotals.map(val=>`<td class="grand-total-cell">₹${val.toFixed(2)}</td>`).join('')}
        <td class="grand-total-cell">₹${userTotals.reduce((a,b)=>a+b,0).toFixed(2)}</td>
      </tr>
      </table></div>`;

    // Calculate settlements
    const userShare = {};
    users.forEach(u=>userShare[u]=0);
    expenses.forEach(exp => {
      const total = exp.spentBy.reduce((a,b)=>a+parseFloat(b.amount),0);
      const n = exp.users.length;
      if(n === 0) return;
      exp.users.forEach(u => userShare[u] += total/n);
    });
    const userPaid = {};
    users.forEach((u, ui) => userPaid[u]=userTotals[ui]);
    userOwes = {};
    users.forEach(u => userOwes[u] = userShare[u] - userPaid[u]);
    div.innerHTML += `<h3>Final Balances (All payments go to Organizer)</h3>
    <div class="table-wrapper"><table class="summary-table">
      <tr>
        <th>Person</th>
        <th>Amount to Organizer (${htmlEsc(organizer)})</th>
        <th>Paid</th>
      </tr>
      ${users.map(u=>
        `<tr>
          <td style="${u===organizer?'background:var(--organizer);font-weight:600;':''}">
            ${htmlEsc(u)}${u===organizer?'<br><em>(Organizer)</em>':''}
          </td>
          <td>
            ${u===organizer ? '<b>Collects</b>'
                : (userOwes[u] > 0 ? `<span style="color:#7a45c2;font-weight:500">₹${userOwes[u].toFixed(2)}</span>`
                : userOwes[u] < 0 ? `<span style="color:#3ea663;">-₹${Math.abs(userOwes[u]).toFixed(2)}</span>`
                : '<span style="color:green;">Settled</span>')}
          </td>
          <td>₹${userPaid[u].toFixed(2)}</td>
        </tr>`
      ).join('')}
      </table></div>
      <p style="font-size:0.95em;"><em>Negative: person paid more than their share; positive means the person must pay organizer.<br>
        The organizer collects <b>only</b> from each person the <b>'Amount to Organizer'</b> above.</em></p>
    `;
  }

  function gotoStep(n){
    [1,2,3].forEach(i=>{
      document.getElementById('step'+i).classList.toggle('active', i===n);
    });
    window.scrollTo(0,0);
  }
  function htmlEsc(x){ return (x+'').replace(/</g,"&lt;").replace(/>/g,"&gt;"); }

  function printPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('p','pt','a4');
    let y = 42;
    doc.setFontSize(20);
    doc.setTextColor(62, 40, 122);
    doc.text(splitTitle || 'Group Expense Split', 44, y);
    y += 28;
    doc.setFontSize(13);
    doc.setTextColor(36,32,41);
    doc.text('Organizer: ' + organizer, 44, y);

    // Expenses Table: Separate page
    y += 14;
    doc.addPage();
    y = 50;
    doc.setFontSize(14.5);
    doc.setTextColor(122,69,194);
    doc.text('Expenses List', 44, y);
    doc.autoTable({
      head: [[
        '#', 'Expense Title', 'Persons Sharing', 'Paid By'
      ]],
      body: expenses.map((ex,i)=>
        [
          i+1,
          ex.title,
          ex.users.join(', '),
          ex.spentBy.map(e=>`${e.user}: Rs.${parseFloat(e.amount).toFixed(2)}`).join('\n')
        ]),
      startY: y+8,
      margin: { left: 44, right: 32 },
      theme: 'grid',
      styles: { fillColor: [245, 245, 255], textColor: [36,32,41], fontSize: 10, halign: 'center', },
      headStyles: { fillColor: [122, 69, 194], textColor: [255,255,255], fontStyle: 'bold'},
      alternateRowStyles: { fillColor: [238,238,255] }
    });

    // Persons Split With Organizer: Separate page
    doc.addPage();
    y = 52;
    doc.setFontSize(15);
    doc.setTextColor(122,69,194);
    doc.text('Persons Split With Organizer',44, y);
    doc.setFontSize(11.2);
    let currY = y+15;
    users.forEach(person=>{
      let lines = [];
      let totalShare = 0;
      expenses.forEach((exp)=>{
        if (exp.users.includes(person)) {
          let fullAmt = exp.spentBy.reduce((sum,sb)=>sum + parseFloat(sb.amount),0);
          let split = fullAmt / exp.users.length;
          lines.push({title:exp.title, amt:split});
          totalShare += split;
        }
      });
      let paid = 0;
      expenses.forEach(exp=> {
        exp.spentBy.filter(sb=>sb.user===person).forEach(sb=> paid+=parseFloat(sb.amount) );
      });
      let owes = totalShare - paid;
      if(currY > 700) { doc.addPage(); currY=52; }
      doc.setFont(undefined, "bold");
      doc.setTextColor(122,69,194);
      doc.text(person,54, currY); currY+=8;
      doc.setFont(undefined, "normal");
      doc.setTextColor(36,32,41);
      if(lines.length){
        lines.forEach((l,ix) => {
          if(currY>780){doc.addPage(); currY=52;}
          doc.text(`${ix+1}. ${l.title}: Rs.${l.amt.toFixed(2)}`,69, currY);
          currY+=12;
        });
      } else {
        doc.text("No shared expenses.", 66, currY);
        currY+=12;
      }
      // Proper summary for the person
      currY+=4;
      doc.text(`Total Split: Rs.${totalShare.toFixed(2)}`,62,currY); currY+=12;
      doc.text(`Paid: Rs.${paid.toFixed(2)}`,62, currY); currY+=12;
      let diffStr = (owes===0 ? 'Settled' : owes > 0 ? `You owe organizer: Rs.${owes.toFixed(2)}` : `You paid extra: Rs.${(-owes).toFixed(2)}`);
      doc.setTextColor(owes>0 ? 191: owes<0? 46:62, owes>0?34:owes<0?168:40, owes>0?34:owes<0?74:122);
      doc.text(`Difference: ${diffStr}`,62, currY); 
      doc.setTextColor(36,32,41);
      currY+=18;
    });

    // Expense Details Table: New page
    doc.addPage();
    y = 52;
    doc.setFontSize(13.1);
    doc.setTextColor(122,69,194);
    doc.text("Expense Details Table", 44, y);

    let userExpenseMatrix = users.map(u => expenses.map(e =>
      e.spentBy.filter(sb=>sb.user===u).reduce((acc, sb)=>acc+parseFloat(sb.amount), 0)
    ));
    let expenseTotals = expenses.map(e => e.spentBy.reduce((s,b)=>s+parseFloat(b.amount), 0));
    let userTotals = userExpenseMatrix.map(row => row.reduce((a,b)=>a+b,0));
    doc.autoTable({
      head: [[
        'Person', ...expenses.map(e=>e.title),'Total'
      ]],
      body: users.map((u, ui)=>[
        u,
        ...userExpenseMatrix[ui].map(val=>val ? 'Rs.'+val.toFixed(2) : '-'),
        'Rs.'+userTotals[ui].toFixed(2)
      ]).concat([
        [
          {content:'Expense Total', styles:{ fontStyle:'bold', fillColor:[122,69,194], textColor:[255,255,255] }},
          ...expenseTotals.map(t=>({content:'Rs.'+t.toFixed(2), styles:{ fontStyle:'bold', fillColor:[122,69,194], textColor:[255,255,255] }})),
          {content:'Rs.'+userTotals.reduce((a,b)=>a+b,0).toFixed(2), styles:{ fontStyle:'bold', fillColor:[122,69,194], textColor:[255,255,255] }}
        ]
      ]),
      startY: y+10,
      margin: { left: 44, right: 32 },
      theme: 'grid',
      styles: { fontSize: 10, halign:'center', cellPadding:2 },
      headStyles: { fillColor: [122,69,194], textColor: [255,255,255], fontStyle: 'bold'},
      alternateRowStyles: { fillColor: [238,238,255] }
    });

    // Final Balances Table: New page
    doc.addPage();
    y = 55;
    doc.setFontSize(13.7);
    doc.setTextColor(122,69,194);
    doc.text('Final Balances (All payments go to Organizer)',44, y);

    const userShare = {};
    users.forEach(u=>userShare[u]=0);
    expenses.forEach(exp => {
      const total = exp.spentBy.reduce((a,b)=>a+parseFloat(b.amount),0);
      const n = exp.users.length;
      if(n === 0) return;
      exp.users.forEach(u => userShare[u] += total/n);
    });
    const userPaid = {};
    users.forEach((u, ui) => userPaid[u]=userTotals[ui]);
    userOwes = {};
    users.forEach(u => userOwes[u] = userShare[u] - userPaid[u]);
    doc.autoTable({
      head: [['Person','Amount to Organizer ('+organizer+')','Paid']],
      body: users.map(u=>[
        u+(u === organizer?' (Organizer)':''),
        u===organizer ? 'Collects'
         : (userOwes[u] > 0 ? `Rs.${userOwes[u].toFixed(2)}` : userOwes[u] < 0 ? `-Rs.${Math.abs(userOwes[u]).toFixed(2)}` : 'Settled'),
        `Rs.${userPaid[u].toFixed(2)}`
      ]),
      startY: y+9,
      margin: { left:44, right: 32 },
      theme: 'grid',
      styles: { fontSize: 10, halign:'center', fillColor: [250,250,255] },
      headStyles: { fillColor: [122,69,194], textColor: [255,255,255], fontStyle: 'bold'}
    });
    doc.save((splitTitle||'Split-Settlement').replace(/[^a-z0-9]+/gi,'_')+'.pdf');
  }

  function restart(){
    if(confirm("Start over? All data will be lost.")) location.reload();
  }
  renderSpentByList();
