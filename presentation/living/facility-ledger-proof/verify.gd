extends SceneTree
func _initialize():call_deferred("run")
func json(path):return JSON.parse_string(FileAccess.get_file_as_string("res://"+path+".json"))
func check(ok:bool,message:String):
 if not ok:
  push_error(message)
  quit(1)
  return false
 return true
func run():
 var ui=load("res://daybook.gd").new()
 root.add_child(ui)
 await process_frame
 var f=json("fixture")
 var title="%s · %d%% holding · %s"%[str(f.name),int(f.share),str(f.registration)]
 ui.show_view(json("owner"),"Actual owner")
 if not check(ui.payroll_text.text.contains(title),"Actual facility title absent"):return
 var st=f.statement
 var line="Week %d · opening %dd · receipts %dd · expenses %dd · closing %dd"%[int(st.week),int(st.opening),int(st.income),int(st.expense),int(st.closing)]
 if not check(ui.payroll_text.text.contains(line),"Actual enterprise statement missing"):return
 if not check(ui.payroll_text.text.contains("Trade %dd · payroll %dd"%[int(f.tradeReceipts),int(f.payroll)]),"Dated trades and wages absent"):return
 ui.actions["payroll"].pressed.emit()
 if not check(ui.payroll_panel.visible,"Accounts and payroll control does not open"):return
 ui.show_view(json("outsider"),"Unrelated resident")
 if not check(not ui.payroll_text.text.contains(title),"Unrelated resident received private facility ledger"):return
 print("PASS: actual title, enterprise statement, stock and payroll on native Daybook; outsider redacted")
 quit(0)
