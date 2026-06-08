import { useState, useEffect, useRef } from "react";
import LOGO2 from "./assets/LOGO2.png";
import "./assets/main.css";

function App() {
  const [folders, setFolders] = useState(() => {
    try {
      const saved = localStorage.getItem("my-folders")
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length > 0) {
          const hasRoot = parsed.some(f => f.id === 'root')
          let finalFolders = hasRoot ? parsed : [{ id: 'root', name: 'To DO List 📝', todos: [] }, ...parsed]
          return finalFolders.map(f => ({ ...f, todos: Array.isArray(f.todos) ? f.todos : [] }))
        }
      }
    } catch (error) {
      console.error("ข้อมูลเก่ามีปัญหา", error)
    }
    return [{ id: 'root', name: 'To DO List 📝', todos: [] }]
  })

  const [inputs, setInputs] = useState({})
  const [showFolderInput, setShowFolderInput] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')

  const dragItem = useRef(null)
  const dragOverItem = useRef(null)

  useEffect(() => {
    localStorage.setItem("my-folders", JSON.stringify(folders))
  }, [folders])

  // --- เพิ่มงาน (เพิ่ม isCompleted: false เป็นค่าเริ่มต้น) ---
  const addTodo = (folderId) => {
    const text = inputs[folderId]
    if (text && text.trim()) {
      setFolders(folders.map(f => {
        if (f.id === folderId) {
          // เพิ่ม isCompleted เข้าไปในระบบ
          return { ...f, todos: [...(f.todos || []), { text: text.trim(), isEditing: false, isCompleted: false }] }
        }
        return f
      }))
      setInputs({ ...inputs, [folderId]: '' })
    }
  }

  const deleteTodo = (folderId, todoIndex) => {
    setFolders(folders.map(f => {
      if (f.id === folderId) return { ...f, todos: (f.todos || []).filter((_, i) => i !== todoIndex) }
      return f
    }))
  }

  const toggleEdit = (folderId, todoIndex) => {
    setFolders(folders.map(f => {
      if (f.id === folderId) {
        const newTodos = [...(f.todos || [])]
        if (newTodos[todoIndex]) newTodos[todoIndex].isEditing = !newTodos[todoIndex].isEditing
        return { ...f, todos: newTodos }
      }
      return f
    }))
  }

  const saveEdit = (folderId, todoIndex, newText) => {
    setFolders(folders.map(f => {
      if (f.id === folderId) {
        const newTodos = [...(f.todos || [])]
        if (newTodos[todoIndex]) {
          newTodos[todoIndex].text = newText
          newTodos[todoIndex].isEditing = false
        }
        return { ...f, todos: newTodos }
      }
      return f
    }))
  }

  // 🌟 ฟังก์ชันใหม่! สำหรับสลับสถานะ ติ๊กถูก/เอาออก
  const toggleComplete = (folderId, todoIndex) => {
    setFolders(folders.map(f => {
      if (f.id === folderId) {
        const newTodos = [...(f.todos || [])]
        if (newTodos[todoIndex]) {
          // สลับค่า true/false ของการติ๊กถูก
          newTodos[todoIndex].isCompleted = !newTodos[todoIndex].isCompleted
        }
        return { ...f, todos: newTodos }
      }
      return f
    }))
  }

  // --- ลากวาง (Drag & Drop) ---
  const handleDragStart = (e, folderId, index) => { dragItem.current = { folderId, index } }
  const handleDragEnter = (e, folderId, index) => { dragOverItem.current = { folderId, index } }
  const handleDrop = (e, dropFolderId) => {
    e.preventDefault()
    if (!dragItem.current) return
    const { folderId: sourceFolderId, index: sourceIndex } = dragItem.current
    const targetFolderId = dropFolderId
    const targetIndex = dragOverItem.current?.folderId === dropFolderId ? dragOverItem.current.index : -1

    setFolders(prev => {
      const newFolders = JSON.parse(JSON.stringify(prev)) 
      const sFolder = newFolders.find(f => f.id === sourceFolderId)
      const tFolder = newFolders.find(f => f.id === targetFolderId)
      
      if (!sFolder || !tFolder) return prev

      const [movedItem] = sFolder.todos.splice(sourceIndex, 1)
      if (movedItem) {
        targetIndex === -1 ? tFolder.todos.push(movedItem) : tFolder.todos.splice(targetIndex, 0, movedItem)
      }
      return newFolders
    })
    dragItem.current = null; dragOverItem.current = null
  }

  return (
    <div className="app-wrapper">
      <div className="title-bar">
        <button onClick={() => window.api?.minimize()}> — </button>
        <button onClick={() => window.api?.close()}> ✕ </button>
        <button onClick={() => window.api?.quit()}> EXIT </button>
      </div>

      <div className="container">
        <div className="mascot-zone">
          <img src={LOGO2} alt="Mascot" className="mascot-img" />
        </div>

        <div style={{ textAlign: 'center', marginBottom: '15px' }}>
          {!showFolderInput ? (
            <button onClick={() => setShowFolderInput(true)} style={{ background: '#bd00ff', color: 'white', padding: '6px 15px', borderRadius: '20px', border: 'none', cursor: 'pointer', fontSize: '12px' }}>
              + สร้างแฟ้มแยกหมวดหมู่
            </button>
          ) : (
            <div style={{ display: 'inline-flex', gap: '5px', background: 'rgba(255,255,255,0.2)', padding: '8px', borderRadius: '10px' }}>
              <input 
                autoFocus placeholder="ชื่อแฟ้ม..." value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)} 
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newFolderName.trim()) {
                    setFolders([...folders, { id: Date.now().toString(), name: newFolderName.trim(), todos: [] }]);
                    setNewFolderName(''); setShowFolderInput(false);
                  }
                }}
                style={{ padding: '5px', borderRadius: '5px', border: 'none', outline: 'none' }}
              />
              <button onClick={() => { if(newFolderName.trim()) { setFolders([...folders, { id: Date.now().toString(), name: newFolderName.trim(), todos: [] }]); setNewFolderName(''); setShowFolderInput(false) } }} style={{ background: '#bd00ff', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer' }}>✓</button>
              <button onClick={() => { setNewFolderName(''); setShowFolderInput(false); }} style={{ background: '#ff4444', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer' }}>✕</button>
            </div>
          )}
        </div>

        {folders.map((folder) => {
          const isRoot = folder.id === 'root';
          
          return (
            <div key={folder.id} className="todo-zone" onDragOver={(e) => e.preventDefault()} onDrop={(e) => handleDrop(e, folder.id)}>
              <div style={{ display: 'flex', justifyContent: isRoot ? 'center' : 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <h2 style={{ margin: 0 }}>{folder.name}</h2>
                {!isRoot && <button onClick={() => setFolders(folders.filter(f => f.id !== folder.id))} style={{ background: 'transparent', border: 'none', color: '#ff4444', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>}
              </div>

              <div className="input-group">
                <input 
                  value={inputs[folder.id] || ''} 
                  onChange={(e) => setInputs({...inputs, [folder.id]: e.target.value})} 
                  placeholder={isRoot ? "พิมพ์งานใหม่..." : `พิมพ์งานในแฟ้ม ${folder.name}...`} 
                  onKeyDown={(e) => e.key === 'Enter' && addTodo(folder.id)} 
                />
                <button onClick={() => addTodo(folder.id)}>เพิ่ม</button>
              </div>
              
              <ul className="todo-list">
                {(folder.todos || []).map((todo, idx) => (
                  <li key={idx} draggable onDragStart={(e) => handleDragStart(e, folder.id, idx)} onDragEnter={(e) => handleDragEnter(e, folder.id, idx)} onDragOver={(e) => e.preventDefault()}>
                    {todo.isEditing ? (
                      <input 
                        defaultValue={todo.text} 
                        onBlur={(e) => saveEdit(folder.id, idx, e.target.value)} 
                        onKeyDown={(e) => e.key === 'Enter' && saveEdit(folder.id, idx, e.target.value)}
                        autoFocus style={{ width: '100%', padding: '5px', borderRadius: '5px', border: '1px solid #bd00ff' }} 
                      />
                    ) : (
                      <>
                        {/* 🌟 จุดที่แก้ไข: ผูกค่า checked เข้ากับตัวแปร และดักจับ onChange */}
                        <input 
                          type="checkbox" 
                          checked={todo.isCompleted || false} 
                          onChange={() => toggleComplete(folder.id, idx)} 
                          style={{ cursor: 'pointer' }}
                        /> 
                        
                        {/* 🌟 ลูกเล่นพิเศษ: ขีดฆ่าตัวหนังสือและทำสีจางเมื่อติ๊กถูก */}
                        <span style={{ 
                          flex: 1, 
                          margin: '0 10px', 
                          textDecoration: todo.isCompleted ? 'line-through' : 'none',
                          color: todo.isCompleted ? 'rgba(0,0,0,0.4)' : '#333',
                          transition: 'all 0.2s'
                        }}>
                          {todo.text}
                        </span>
                        
                        <button onClick={() => toggleEdit(folder.id, idx)}>แก้ไข</button>
                        <button onClick={() => deleteTodo(folder.id, idx)}>ลบ</button>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default App