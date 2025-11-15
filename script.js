document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('circuitCanvas');
    const ctx = canvas.getContext('2d');
    const sidebar = document.getElementById('sidebar');
    const status = document.getElementById('status');
    
    // Mode buttons
    const selectModeBtn = document.getElementById('selectMode');
    const connectModeBtn = document.getElementById('connectMode');
    const deleteModeBtn = document.getElementById('deleteMode');
    const clearAllBtn = document.getElementById('clearAll');
    
    // State variables
    const components = [];
    const connections = [];
    let currentMode = 'select'; // 'select', 'connect', 'delete'
    let selectedComponent = null;
    let dragging = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
    let selectedIndex = null;
    
    // Connection state
    let connectingFrom = null;
    let tempConnection = null;
    
    // Component definitions with enhanced visuals
    const componentData = {
        resistor: { 
            label: 'R', width: 60, height: 20, color: '#8B4513',
            terminals: [{x: -30, y: 0}, {x: 30, y: 0}]
        },
        capacitor: { 
            label: 'C', width: 40, height: 30, color: '#4169E1',
            terminals: [{x: -20, y: 0}, {x: 20, y: 0}]
        },
        inductor: { 
            label: 'L', width: 50, height: 25, color: '#228B22',
            terminals: [{x: -25, y: 0}, {x: 25, y: 0}]
        },
        diode: { 
            label: 'D', width: 30, height: 25, color: '#FF4500',
            terminals: [{x: -15, y: 0}, {x: 15, y: 0}]
        },
        led: { 
            label: 'LED', width: 35, height: 25, color: '#FFD700',
            terminals: [{x: -17, y: 0}, {x: 17, y: 0}]
        },
        vsource: { 
            label: 'V', width: 40, height: 40, color: '#DC143C',
            terminals: [{x: 0, y: -20}, {x: 0, y: 20}]
        },
        ground: { 
            label: 'GND', width: 30, height: 20, color: '#2F4F4F',
            terminals: [{x: 0, y: -10}]
        },
        switch: { 
            label: 'SW', width: 40, height: 20, color: '#8A2BE2',
            terminals: [{x: -20, y: 0}, {x: 20, y: 0}]
        }
    };

    // Enhanced component drawing
    function drawComponent(component, index) {
        const data = componentData[component.type];
        const isSelected = selectedIndex === index;
        
        ctx.save();
        
        // Shadow for depth
        if (isSelected) {
            ctx.shadowColor = '#007acc';
            ctx.shadowBlur = 10;
            ctx.shadowOffsetX = 2;
            ctx.shadowOffsetY = 2;
        }
        
        // Component body
        ctx.fillStyle = data.color;
        ctx.strokeStyle = isSelected ? '#007acc' : '#000';
        ctx.lineWidth = isSelected ? 3 : 1;
        
        const x = component.x - data.width / 2;
        const y = component.y - data.height / 2;
        
        // Draw component shape
        if (component.type === 'resistor') {
            // Zigzag for resistor
            ctx.beginPath();
            ctx.moveTo(component.x - 30, component.y);
            ctx.lineTo(component.x - 20, component.y - 10);
            ctx.lineTo(component.x - 10, component.y + 10);
            ctx.lineTo(component.x, component.y - 10);
            ctx.lineTo(component.x + 10, component.y + 10);
            ctx.lineTo(component.x + 20, component.y - 10);
            ctx.lineTo(component.x + 30, component.y);
            ctx.stroke();
        } else if (component.type === 'capacitor') {
            // Two parallel lines
            ctx.beginPath();
            ctx.moveTo(component.x - 5, component.y - 15);
            ctx.lineTo(component.x - 5, component.y + 15);
            ctx.moveTo(component.x + 5, component.y - 15);
            ctx.lineTo(component.x + 5, component.y + 15);
            ctx.stroke();
        } else if (component.type === 'diode') {
            // Triangle and line
            ctx.beginPath();
            ctx.moveTo(component.x - 10, component.y - 10);
            ctx.lineTo(component.x, component.y);
            ctx.lineTo(component.x - 10, component.y + 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(component.x, component.y - 10);
            ctx.lineTo(component.x, component.y + 10);
            ctx.stroke();
        } else if (component.type === 'vsource') {
            // Circle
            ctx.beginPath();
            ctx.arc(component.x, component.y, 18, 0, 2 * Math.PI);
            ctx.fill();
            ctx.stroke();
        } else {
            // Default rectangle
            ctx.fillRect(x, y, data.width, data.height);
            ctx.strokeRect(x, y, data.width, data.height);
        }
        
        // Draw terminals
        ctx.fillStyle = '#FF0000';
        data.terminals.forEach(terminal => {
            ctx.beginPath();
            ctx.arc(component.x + terminal.x, component.y + terminal.y, 3, 0, 2 * Math.PI);
            ctx.fill();
        });
        
        // Label
        ctx.fillStyle = '#000';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(data.label, component.x, component.y + data.height/2 + 15);
        
        ctx.restore();
    }

    // Enhanced connection drawing
    function drawConnection(conn) {
        const comp1 = components[conn.from];
        const comp2 = components[conn.to];
        
        if (!comp1 || !comp2) return;
        
        ctx.strokeStyle = '#0066CC';
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        
        // Find best terminals to connect
        const term1 = findNearestTerminal(comp1, comp2);
        const term2 = findNearestTerminal(comp2, comp1);
        
        const x1 = comp1.x + term1.x;
        const y1 = comp1.y + term1.y;
        const x2 = comp2.x + term2.x;
        const y2 = comp2.y + term2.y;
        
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        
        // Connection points
        ctx.fillStyle = '#0066CC';
        ctx.beginPath();
        ctx.arc(x1, y1, 4, 0, 2 * Math.PI);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x2, y2, 4, 0, 2 * Math.PI);
        ctx.fill();
    }
    
    function findNearestTerminal(comp1, comp2) {
        const data1 = componentData[comp1.type];
        let minDist = Infinity;
        let bestTerminal = data1.terminals[0];
        
        data1.terminals.forEach(terminal => {
            const x1 = comp1.x + terminal.x;
            const y1 = comp1.y + terminal.y;
            const dist = Math.sqrt((x1 - comp2.x) ** 2 + (y1 - comp2.y) ** 2);
            if (dist < minDist) {
                minDist = dist;
                bestTerminal = terminal;
            }
        });
        
        return bestTerminal;
    }

    // Render everything
    function renderCanvas() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw connections first (behind components)
        connections.forEach(conn => drawConnection(conn));
        
        // Draw temporary connection line
        if (tempConnection) {
            ctx.strokeStyle = '#FF6600';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(tempConnection.x1, tempConnection.y1);
            ctx.lineTo(tempConnection.x2, tempConnection.y2);
            ctx.stroke();
            ctx.setLineDash([]);
        }
        
        // Draw components
        components.forEach((component, index) => drawComponent(component, index));
        
        // Highlight connecting component
        if (connectingFrom !== null) {
            const comp = components[connectingFrom];
            ctx.strokeStyle = '#FF6600';
            ctx.lineWidth = 3;
            ctx.setLineDash([3, 3]);
            const data = componentData[comp.type];
            ctx.strokeRect(comp.x - data.width/2 - 5, comp.y - data.height/2 - 5, 
                          data.width + 10, data.height + 10);
            ctx.setLineDash([]);
        }
    }

    // Mode switching
    function setMode(mode) {
        currentMode = mode;
        connectingFrom = null;
        tempConnection = null;
        selectedIndex = null;
        
        // Update button states
        document.querySelectorAll('.mode-btn').forEach(btn => btn.classList.remove('active'));
        
        switch(mode) {
            case 'select':
                selectModeBtn.classList.add('active');
                status.textContent = 'Select Mode - Click and drag components';
                canvas.style.cursor = 'default';
                break;
            case 'connect':
                connectModeBtn.classList.add('active');
                status.textContent = 'Connect Mode - Click two components to wire them';
                canvas.style.cursor = 'crosshair';
                break;
            case 'delete':
                deleteModeBtn.classList.add('active');
                status.textContent = 'Delete Mode - Click components or connections to remove';
                canvas.style.cursor = 'not-allowed';
                break;
        }
        
        renderCanvas();
    }

    // Event listeners for mode buttons
    selectModeBtn.addEventListener('click', () => setMode('select'));
    connectModeBtn.addEventListener('click', () => setMode('connect'));
    deleteModeBtn.addEventListener('click', () => setMode('delete'));
    
    clearAllBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear all components and connections?')) {
            components.length = 0;
            connections.length = 0;
            renderCanvas();
        }
    });

    // Find component at position
    function getComponentAt(x, y) {
        for (let i = components.length - 1; i >= 0; i--) {
            const component = components[i];
            const data = componentData[component.type];
            if (x >= component.x - data.width / 2 && x <= component.x + data.width / 2 &&
                y >= component.y - data.height / 2 && y <= component.y + data.height / 2) {
                return i;
            }
        }
        return null;
    }

    // Drag and drop from sidebar
    sidebar.addEventListener('dragstart', (e) => {
        if (e.target.dataset.component) {
            selectedComponent = e.target.dataset.component;
        }
    });

    canvas.addEventListener('dragover', (e) => {
        e.preventDefault();
    });

    canvas.addEventListener('drop', (e) => {
        e.preventDefault();
        if (selectedComponent) {
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            components.push({
                type: selectedComponent,
                x: x,
                y: y,
                id: Date.now() // Unique ID
            });
            renderCanvas();
            selectedComponent = null;
        }
    });

    // Mouse interactions
    canvas.addEventListener('mousedown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const componentIndex = getComponentAt(x, y);

        if (currentMode === 'select') {
            if (componentIndex !== null) {
                dragging = true;
                selectedIndex = componentIndex;
                const component = components[componentIndex];
                dragOffsetX = x - component.x;
                dragOffsetY = y - component.y;
            } else {
                selectedIndex = null;
            }
        } else if (currentMode === 'connect') {
            if (componentIndex !== null) {
                if (connectingFrom === null) {
                    connectingFrom = componentIndex;
                    status.textContent = 'Now click the second component to connect';
                } else if (connectingFrom !== componentIndex) {
                    // Create connection
                    const existingConnection = connections.find(conn => 
                        (conn.from === connectingFrom && conn.to === componentIndex) ||
                        (conn.from === componentIndex && conn.to === connectingFrom)
                    );
                    
                    if (!existingConnection) {
                        connections.push({
                            from: connectingFrom,
                            to: componentIndex,
                            id: Date.now()
                        });
                    }
                    
                    connectingFrom = null;
                    tempConnection = null;
                    status.textContent = 'Connect Mode - Click two components to wire them';
                } else {
                    // Same component clicked, cancel
                    connectingFrom = null;
                    tempConnection = null;
                    status.textContent = 'Connect Mode - Click two components to wire them';
                }
            }
        } else if (currentMode === 'delete') {
            if (componentIndex !== null) {
                // Remove component and its connections
                connections.splice(0, connections.length, 
                    ...connections.filter(conn => 
                        conn.from !== componentIndex && conn.to !== componentIndex
                    ).map(conn => ({
                        ...conn,
                        from: conn.from > componentIndex ? conn.from - 1 : conn.from,
                        to: conn.to > componentIndex ? conn.to - 1 : conn.to
                    }))
                );
                components.splice(componentIndex, 1);
            }
        }
        
        renderCanvas();
    });

    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (dragging && currentMode === 'select' && selectedIndex !== null) {
            components[selectedIndex].x = x - dragOffsetX;
            components[selectedIndex].y = y - dragOffsetY;
            renderCanvas();
        }
        
        // Update temporary connection line
        if (connectingFrom !== null && currentMode === 'connect') {
            const comp = components[connectingFrom];
            const terminal = findNearestTerminal(comp, {x, y});
            tempConnection = {
                x1: comp.x + terminal.x,
                y1: comp.y + terminal.y,
                x2: x,
                y2: y
            };
            renderCanvas();
        }
    });

    canvas.addEventListener('mouseup', () => {
        dragging = false;
    });

    // Context menu for component properties
    canvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const componentIndex = getComponentAt(x, y);
        
        if (componentIndex !== null) {
            const component = components[componentIndex];
            const newLabel = prompt(`Enter new label for ${component.type}:`, 
                                   componentData[component.type].label);
            if (newLabel) {
                // Create a copy to avoid modifying the template
                componentData[component.type] = {
                    ...componentData[component.type],
                    label: newLabel
                };
                renderCanvas();
            }
        }
    });

    // Initial render
    setMode('select');
    renderCanvas();
});

