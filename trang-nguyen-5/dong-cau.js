/* Dong cau de luyen Trang Nguyen lop 5: cau tuong duong de that cac nam truoc,
   khong sao chep nguyen van. Bo sung hinh anh, media dung vong, dang con mong,
   xao tron khuon va tu luan Thi Dinh. */
(function(){
"use strict";
function svgScene(icon, sky, ground, extra){
  var s = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'>"
    + "<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='"+sky+"'/><stop offset='1' stop-color='#ffffff'/></linearGradient></defs>"
    + "<rect width='640' height='360' fill='url(#g)'/>"
    + "<circle cx='548' cy='62' r='38' fill='#ffd94d' stroke='#f2b705' stroke-width='5'/>"
    + "<ellipse cx='118' cy='70' rx='72' ry='28' fill='#ffffff' opacity='.92'/><ellipse cx='176' cy='58' rx='52' ry='24' fill='#ffffff' opacity='.92'/>"
    + "<path d='M0 258 Q160 218 320 252 T640 244 V360 H0 Z' fill='"+ground+"'/>"
    + (extra||"")
    + "<text x='320' y='238' font-size='150' text-anchor='middle'>"+icon+"</text>"
    + "</svg>";
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(s);
}
var SCENES = [
 {icon:"🪁", sky:"#aee2ff", ground:"#8fd07a", noun:"cánh diều", sentence:"Cánh diều bay cao trên bầu trời xanh.", fillQ:"Xem hình rồi điền từ còn thiếu: “…… bay cao trên bầu trời xanh.”", fillA:"Cánh diều", accept:["cánh diều","diều"]},
 {icon:"🌳", sky:"#bfe8ff", ground:"#79c96f", noun:"cây xanh", sentence:"Cây xanh tỏa bóng mát xuống sân trường.", fillQ:"Xem hình rồi điền từ còn thiếu: “…… tỏa bóng mát xuống sân trường.”", fillA:"Cây xanh", accept:["cây xanh","cây"]},
 {icon:"🚣", sky:"#bfe3ff", ground:"#57b7d6", noun:"chiếc thuyền", sentence:"Chiếc thuyền nhỏ nhẹ nhàng trôi trên mặt nước.", fillQ:"Xem hình rồi điền từ còn thiếu: “…… nhỏ nhẹ nhàng trôi trên mặt nước.”", fillA:"Chiếc thuyền", accept:["chiếc thuyền","thuyền"]},
 {icon:"🏮", sky:"#ffe3b3", ground:"#c98b5e", noun:"chiếc đèn lồng", sentence:"Chiếc đèn lồng đỏ rực rỡ trong đêm hội.", fillQ:"Xem hình rồi điền từ còn thiếu: “…… đỏ rực rỡ trong đêm hội.”", fillA:"Chiếc đèn lồng", accept:["chiếc đèn lồng","đèn lồng"]},
 {icon:"🌾", sky:"#cdefff", ground:"#e8cf6a", noun:"bông lúa", sentence:"Bông lúa vàng óng trĩu hạt trên cánh đồng.", fillQ:"Xem hình rồi điền từ còn thiếu: “…… vàng óng trĩu hạt trên cánh đồng.”", fillA:"Bông lúa", accept:["bông lúa","lúa"]},
 {icon:"📚", sky:"#e6ddff", ground:"#b7a6e8", noun:"những quyển sách", sentence:"Những quyển sách được xếp ngay ngắn trên giá.", fillQ:"Xem hình rồi điền từ còn thiếu: “…… được xếp ngay ngắn trên giá.”", fillA:"Những quyển sách", accept:["những quyển sách","quyển sách","sách"]},
 {icon:"🌧️", sky:"#c7d7e8", ground:"#7fb2c9", noun:"cơn mưa", sentence:"Cơn mưa rào tưới mát những hàng cây.", fillQ:"Xem hình rồi điền từ còn thiếu: “…… rào tưới mát những hàng cây.”", fillA:"Cơn mưa", accept:["cơn mưa","mưa"]},
 {icon:"🐃", sky:"#c9ecff", ground:"#8fca7d", noun:"con trâu", sentence:"Con trâu thong thả gặm cỏ bên bờ ruộng.", fillQ:"Xem hình rồi điền từ còn thiếu: “…… thong thả gặm cỏ bên bờ ruộng.”", fillA:"Con trâu", accept:["con trâu","trâu"]},
 {icon:"🌸", sky:"#ffe0ef", ground:"#a8d98a", noun:"bông hoa", sentence:"Bông hoa nở tươi thắm trong nắng sớm.", fillQ:"Xem hình rồi điền từ còn thiếu: “…… nở tươi thắm trong nắng sớm.”", fillA:"Bông hoa", accept:["bông hoa","hoa"]},
 {icon:"🚲", sky:"#d8f3ff", ground:"#9ad1a0", noun:"chiếc xe đạp", sentence:"Chiếc xe đạp bon bon trên con đường làng.", fillQ:"Xem hình rồi điền từ còn thiếu: “…… bon bon trên con đường làng.”", fillA:"Chiếc xe đạp", accept:["chiếc xe đạp","xe đạp"]},
 {icon:"🏖️", sky:"#bdefff", ground:"#f2dc9b", noun:"bãi biển", sentence:"Bãi biển trải dài với cát vàng và sóng vỗ.", fillQ:"Xem hình rồi điền từ còn thiếu: “…… trải dài với cát vàng và sóng vỗ.”", fillA:"Bãi biển", accept:["bãi biển","biển"]},
 {icon:"🏔️", sky:"#d9ecff", ground:"#8fb8a8", noun:"ngọn núi", sentence:"Ngọn núi cao sừng sững giữa mây trời.", fillQ:"Xem hình rồi điền từ còn thiếu: “…… cao sừng sững giữa mây trời.”", fillA:"Ngọn núi", accept:["ngọn núi","núi"]}
];
SCENES.forEach(function(sc){ sc.img = svgScene(sc.icon, sc.sky, sc.ground); });

var THIN = {
 7:[
  {q:"Trong câu “Nó tự mình làm xong bài tập.”, từ nào là đại từ?",opts:["Nó","tự","làm","bài tập"],ans:"Nó"},
  {q:"Câu nào dùng dấu hai chấm đúng?",opts:["Mẹ dặn: “Con nhớ đội mũ khi ra nắng.”","Mẹ: dặn con nhớ đội mũ.","Mẹ dặn con: nhớ đội mũ khi ra nắng.","Mẹ dặn “Con: nhớ đội mũ.”"],ans:"Mẹ dặn: “Con nhớ đội mũ khi ra nắng.”"},
  {q:"Từ “mắt” trong cụm nào mang nghĩa chuyển?",opts:["mắt em bé","mắt lưới","đôi mắt","mắt cá chân bị đau"],ans:"mắt lưới"},
  {q:"Câu nào có từ đa nghĩa được dùng với nghĩa gốc?",opts:["Chân bàn bị lung lay.","Mũi thuyền hướng ra biển.","Bé chạy bằng đôi chân trần.","Cánh cửa mở rộng."],ans:"Bé chạy bằng đôi chân trần."}
 ],
 8:[
  {q:"Câu nào là câu ghép?",opts:["Trời mưa to nên đường rất trơn.","Em đi học bằng xe đạp.","Cánh đồng lúa chín vàng.","Bạn Lan hát rất hay."],ans:"Trời mưa to nên đường rất trơn."},
  {q:"Kết từ nào nối hai vế câu chỉ quan hệ nguyên nhân – kết quả?",opts:["vì… nên…","tuy… nhưng…","nếu… thì…","không những… mà còn…"],ans:"vì… nên…"},
  {q:"Trong câu “Buổi sáng, chim hót líu lo trên cành.”, bộ phận nào là trạng ngữ?",opts:["Buổi sáng","chim","hót líu lo","trên cành"],ans:"Buổi sáng"},
  {q:"Chủ ngữ trong câu “Những chú chim non đang tập bay.” là gì?",opts:["Những chú chim non","đang tập bay","tập bay","chim non đang"],ans:"Những chú chim non"}
 ],
 9:[
  {q:"Hai vế trong câu “Tuy trời mưa nhưng các bạn vẫn đến trường đúng giờ.” có quan hệ gì?",opts:["tương phản","nguyên nhân – kết quả","giả thiết – kết quả","tăng tiến"],ans:"tương phản"},
  {q:"Câu nào có quan hệ tăng tiến giữa hai vế?",opts:["Không những học giỏi mà bạn ấy còn rất chăm ngoan.","Vì trời nắng nên em đội mũ.","Nếu chăm học thì em sẽ tiến bộ.","Tuy mệt nhưng bác vẫn làm việc."],ans:"Không những học giỏi mà bạn ấy còn rất chăm ngoan."},
  {q:"Vị ngữ trong câu “Dưới bóng cây, chúng em đọc sách.” là gì?",opts:["đọc sách","chúng em","Dưới bóng cây","chúng em đọc sách"],ans:"đọc sách"},
  {q:"Nhận xét nào đúng về câu “Mặt hồ phẳng lặng như một tấm gương.”?",opts:["Có biện pháp so sánh","Có biện pháp nhân hóa","Là câu ghép","Không có chủ ngữ"],ans:"Có biện pháp so sánh"}
 ],
 10:[
  {q:"Câu ghép nào thể hiện quan hệ giả thiết – kết quả?",opts:["Nếu con chăm chỉ luyện tập thì con sẽ tiến bộ.","Vì con chăm chỉ nên con tiến bộ.","Tuy khó nhưng con vẫn cố gắng.","Con không những chăm chỉ mà còn sáng tạo."],ans:"Nếu con chăm chỉ luyện tập thì con sẽ tiến bộ."},
  {q:"Trong câu “Khi mặt trời lên, sương tan dần trên lá.”, vế đầu chỉ điều gì?",opts:["thời gian","nguyên nhân","mục đích","tương phản"],ans:"thời gian"},
  {q:"Từ “đồng” trong “đồng lúa” và “đồng xu” là hiện tượng gì?",opts:["từ đồng âm","từ đồng nghĩa","từ trái nghĩa","từ láy"],ans:"từ đồng âm"},
  {q:"Câu nào có cả trạng ngữ và câu ghép?",opts:["Buổi chiều, vì trời mát nên chúng em ra sân chơi.","Chúng em ra sân chơi.","Buổi chiều trời rất mát.","Vì trời mát nên chúng em chơi."],ans:"Buổi chiều, vì trời mát nên chúng em ra sân chơi."}
 ]
};

function clone(x){ return JSON.parse(JSON.stringify(x)); }
function pick(arr, seed){ return arr[Math.abs(seed) % arr.length]; }
function allQuestions(ex){ var a=[]; ex.sections.forEach(function(s){ s.qs.forEach(function(q){ a.push(q); }); }); return a; }

function transform(key, ex){
  var m = key.match(/^(\d+)-(\d+)$/); if(!m || !ex || ex._dongCau) return;
  var stage = +m[1], num = +m[2], seed = stage*17 + num*7;
  ex = clone(ex); ex._dongCau = true;
  var qs = allQuestions(ex);
  var mcs = qs.filter(function(q){ return q.type==="mc"; });
  var fills = qs.filter(function(q){ return q.type==="fill"; });
  var matches = qs.filter(function(q){ return q.type==="match"; });
  var s1 = pick(SCENES, seed), s2 = pick(SCENES, seed+5), s3 = pick(SCENES, seed+8);
  // 1) Xem hinh chon cau mieu ta dung (tuong duong dang hinh anh de that)
  if(mcs[0]){
    var wrong = [pick(SCENES,seed+2).sentence, pick(SCENES,seed+4).sentence, pick(SCENES,seed+9).sentence];
    mcs[0].q = "Xem hình rồi chọn câu miêu tả đúng hình:";
    mcs[0].opts = [s1.sentence].concat(wrong); mcs[0].ans = s1.sentence;
    mcs[0].img = s1.img; mcs[0].imgAlt = "Hình minh họa cho câu hỏi";
  }
  // 2) Xem hinh roi dien (fill)
  if(fills[0]){
    fills[0].q = s2.fillQ; fills[0].ans = s2.fillA; fills[0].accept = s2.accept;
    fills[0].img = s2.img; fills[0].imgAlt = "Hình minh họa cho câu hỏi"; delete fills[0].sentence;
  }
  // 3) Ghep hinh voi cau (match 3 hinh)
  if(matches[0]){
    var trio = [s1, s3, pick(SCENES, seed+3)];
    matches[0].q = "Ghép mỗi hình với câu văn miêu tả đúng hình:";
    matches[0].left = ["Hình 1","Hình 2","Hình 3"];
    matches[0].leftImgs = trio.map(function(s){ return s.img; });
    matches[0].right = [trio[1].sentence, trio[2].sentence, trio[0].sentence];
    matches[0].pairs = {0:trio[0].sentence, 1:trio[1].sentence, 2:trio[2].sentence};
  }
  // Dang con mong theo vong, thay 2 cau mc tiep theo
  var thin = THIN[stage] || THIN[7];
  [1,2].forEach(function(k, i){
    if(mcs[k]){ var t = pick(thin, seed+i); mcs[k].q=t.q; mcs[k].opts=t.opts.slice(); mcs[k].ans=t.ans; delete mcs[k].img; }
  });
  // Media dung vong
  if(stage === 10 && mcs[3]){
    var sc = pick(SCENES, seed+6);
    mcs[3].q = "Xem đoạn hình chuyển động và nghe câu đọc, rồi chọn ý đúng:";
    mcs[3].opts = [sc.sentence, pick(SCENES,seed+1).sentence, pick(SCENES,seed+10).sentence, pick(SCENES,seed+11).sentence];
    mcs[3].ans = sc.sentence;
    mcs[3].media = { img: sc.img, audio: sc.sentence };
    delete mcs[3].img;
  }
  if(stage === 9){
    var sc9 = pick(SCENES, seed+6);
    ex.sections.push({ title:"LUYỆN BỔ SUNG — XEM/NGHE RỒI TRẢ LỜI (tùy năm/địa phương, không tính điểm)",
      note:"Phần này chỉ để luyện thêm vì câu âm thanh/video ở Vòng 9 thay đổi theo năm và địa phương.",
      mediaHtml:{ img:sc9.img, audio:sc9.sentence, q:"Xem hình chuyển động, nghe câu đọc rồi tự nói lại ý chính. Bấm nút xem đáp án gợi ý sau khi đã trả lời.", ans:sc9.sentence },
      qs:[] });
  }
  // Xao tron khuon hop ly: xoay thu tu phan theo de, giu cloze lien nhau trong phan cua no
  var secs = ex.sections.filter(function(s){ return s.qs.length; });
  var extra = ex.sections.filter(function(s){ return !s.qs.length; });
  var rot = num % secs.length;
  secs = secs.slice(rot).concat(secs.slice(0, rot));
  ex.sections = secs.concat(extra);
  // Danh so lai 1..30 va cap nhat tieu de/ghi chu theo khoang cau
  var n = 1;
  ex.sections.forEach(function(sec){
    if(!sec.qs.length) return;
    var first = n;
    sec.qs.forEach(function(q){ q.n = n++; });
    var last = n-1;
    sec.title = sec.title.replace(/PHẦN [A-G]/, "PHẦN LUYỆN");
    sec.note = "Câu " + first + (last>first ? "–"+last : "") + ". " + String(sec.note||"").replace(/\(Câu [^)]*\)\.?/g,"").trim();
  });
  STAGE_EXAMS[key] = ex;
}
Object.keys(STAGE_EXAMS).forEach(function(k){ transform(k, STAGE_EXAMS[k]); });

/* Tu luan Thi Dinh: 30 phut, 60 diem, chon 1 trong 2 de */
var ESSAYS = [
 ["Em hãy viết đoạn văn tả một cảnh đẹp quê hương em vào buổi sáng.","Em hãy viết thư cho một người bạn kể về một việc tốt em đã làm."],
 ["Em hãy viết đoạn văn kể về một người thân mà em yêu quý.","Em hãy tả một đồ vật gắn bó với em trong học tập."],
 ["Em hãy viết đoạn văn tả cơn mưa rào ở quê em.","Em hãy kể lại một kỉ niệm đáng nhớ với thầy cô hoặc bạn bè."],
 ["Em hãy viết đoạn văn tả cánh đồng lúa vào mùa chín.","Em hãy viết thư thăm hỏi ông bà ở quê."],
 ["Em hãy tả một con vật nuôi mà em yêu thích.","Em hãy viết đoạn văn nêu cảm nghĩ về một bài thơ em đã học."]
];
window.TN_ESSAYS = ESSAYS;
function injectEssay(){
  var start = document.querySelector("#startScreen .card");
  if(!start || document.getElementById("essayCard")) return;
  var d = document.createElement("div"); d.className="card"; d.id="essayCard";
  d.innerHTML = "<h3 style='margin:0 0 8px;color:#8e44ad'>✍️ Tự luận Thi Đình — 60 điểm</h3>"
    + "<p class='small'>Phần riêng của Vòng 10: chọn 1 trong 2 đề, viết trong 30 phút. Phần này không trộn vào 30 câu trực tuyến 300 điểm.</p>"
    + "<div class='center'><button class='btn' style='background:#8e44ad' onclick='startEssay()'>Mở phần tự luận</button></div>";
  start.parentNode.insertBefore(d, start.nextSibling);
  var scr = document.createElement("div"); scr.id="essayScreen"; scr.className="hidden";
  scr.innerHTML = "<div class='card'><h3 style='color:#8e44ad;margin-top:0'>✍️ Tự luận Thi Đình</h3>"
    + "<div id='essayTimer' style='font-weight:800;font-size:20px;color:#8e44ad'>⏰ 30:00</div>"
    + "<p><b>Chọn 1 trong 2 đề:</b></p><div id='essayPrompts'></div>"
    + "<textarea id='essayText' rows='14' style='width:100%;font-size:17px;line-height:1.6;padding:12px;border:2px solid #c9d9ec;border-radius:12px' placeholder='Con viết bài vào đây…'></textarea>"
    + "<p class='small' id='essayCount'>0 chữ</p>"
    + "<div class='center'><button class='btn' style='background:#8e44ad' onclick='finishEssay()'>Nộp bài tự luận</button> "
    + "<button class='btn gray' onclick='closeEssay()'>Về trang đầu</button></div>"
    + "<div id='essayRubric'></div></div>";
  document.querySelector(".wrap").appendChild(scr);
  var ta = document.getElementById("essayText");
  ta.addEventListener("input", function(){
    var c = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0;
    document.getElementById("essayCount").textContent = c + " chữ";
  });
}
var essayTimer = null, essayRemain = 1800;
window.startEssay = function(){
  injectEssay();
  var pair = ESSAYS[(typeof curExam!=="undefined" ? curExam-1 : 0) % ESSAYS.length];
  document.getElementById("essayPrompts").innerHTML = pair.map(function(p,i){
    return "<label style='display:block;margin:8px 0;font-size:16.5px'><input type='radio' name='essayPick' value='"+i+"'"+(i===0?" checked":"")+"> <b>Đề "+(i+1)+":</b> "+p+"</label>";
  }).join("");
  document.getElementById("startScreen").classList.add("hidden");
  document.getElementById("essayScreen").classList.remove("hidden");
  document.getElementById("essayRubric").innerHTML = "";
  essayRemain = 1800; clearInterval(essayTimer);
  essayTimer = setInterval(function(){
    essayRemain--;
    var m=Math.floor(Math.max(essayRemain,0)/60), s=Math.max(essayRemain,0)%60;
    document.getElementById("essayTimer").textContent = "⏰ "+String(m).padStart(2,"0")+":"+String(s).padStart(2,"0");
    if(essayRemain<=0){ clearInterval(essayTimer); finishEssay(); }
  },1000);
  window.scrollTo(0,0);
};
window.finishEssay = function(){
  clearInterval(essayTimer);
  var words = document.getElementById("essayText").value.trim().split(/\s+/).filter(Boolean).length;
  document.getElementById("essayRubric").innerHTML = "<div class='passage' style='margin-top:14px'><b>Gợi ý chấm theo ý (tối đa 60 điểm):</b><br>"
    + "- Đúng yêu cầu đề, đủ mở bài – thân bài – kết bài: 15 điểm<br>"
    + "- Nội dung rõ ràng, có chi tiết và cảm xúc: 25 điểm<br>"
    + "- Câu văn mạch lạc, dùng từ và biện pháp nghệ thuật phù hợp: 12 điểm<br>"
    + "- Chính tả, dấu câu, trình bày sạch đẹp: 8 điểm<br>"
    + "Bài của con dài khoảng <b>"+words+" chữ</b>. Thầy cô hoặc bố mẹ đọc và chấm theo gợi ý trên nhé!</div>";
};
window.closeEssay = function(){
  clearInterval(essayTimer);
  document.getElementById("essayScreen").classList.add("hidden");
  document.getElementById("startScreen").classList.remove("hidden");
};
window.toggleTnMedia = function(btn){
  var box = btn.closest(".tn-media"); if(!box) return;
  box.classList.toggle("paused");
  btn.textContent = box.classList.contains("paused") ? "▶ Phát hình chuyển động" : "⏸ Tạm dừng";
};
window.speakTn = function(btn){
  var text = btn.getAttribute("data-audio") || "";
  if(!("speechSynthesis" in window)){ alert("Máy này chưa hỗ trợ đọc tiếng Việt. Con xem hình rồi trả lời nhé!"); return; }
  speechSynthesis.cancel();
  var u = new SpeechSynthesisUtterance(text); u.lang = "vi-VN"; u.rate = 0.92;
  speechSynthesis.speak(u);
};
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", injectEssay);
else injectEssay();
})();
