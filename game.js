// 获取Canvas元素和绘图上下文
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');

// 游戏配置
const gridSize = 20;
const tileCount = canvas.width / gridSize;
const colors = {
    snake: {
        head: '#2980b9',
        body: '#2ecc71',
        gradient: ['#3498db', '#2ecc71']
    },
    food: {
        primary: '#e74c3c',
        blink: '#c0392b'
    },
    background: {
        light: '#ecf0f1',
        dark: '#34495e'
    }
};

// 蛇的属性
let snake = [];
let snakeDirection = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let food = {};
let specialFood = null;
let specialFoodTimer = 0;
let score = 0;
let highScore = localStorage.getItem('snakeHighScore') || 0;
let gameSpeed = 150;
let gameInterval;
let gameRunning = false;
let gamePaused = false;
let foodBlinkState = false;
let lastFrameTime = 0;
let foodBlinkInterval;

// 显示最高分
const highScoreElement = document.createElement('span');
highScoreElement.id = 'highScore';
highScoreElement.textContent = highScore;
const scoreLabel = document.querySelector('#score').parentNode;
const highScoreLabel = document.createElement('p');
highScoreLabel.innerHTML = '最高分: <span id="highScore">' + highScore + '</span>';
scoreLabel.parentNode.insertBefore(highScoreLabel, scoreLabel.nextSibling);

// 初始化游戏
function initGame() {
    // 重置蛇的位置和方向
    snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];
    snakeDirection = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    gamePaused = false;
    specialFood = null;
    specialFoodTimer = 0;
    foodBlinkState = false;
    
    // 生成食物
    generateFood();
    
    // 重置分数
    score = 0;
    scoreElement.textContent = score;
    gameSpeed = 150; // 重置游戏速度
    
    // 开始食物闪烁动画
    if (foodBlinkInterval) clearInterval(foodBlinkInterval);
    foodBlinkInterval = setInterval(() => {
        foodBlinkState = !foodBlinkState;
        if (gameRunning && !gamePaused) {
            drawGame();
        }
    }, 500);
    
    // 开始游戏循环
    if (gameInterval) clearInterval(gameInterval);
    gameRunning = true;
    lastFrameTime = performance.now();
    gameLoop(); // 使用requestAnimationFrame替代setInterval
}

// 游戏主循环
function gameLoop(timestamp) {
    if (gamePaused) {
        requestAnimationFrame(gameLoop);
        return;
    }
    
    // 计算经过的时间
    const deltaTime = timestamp - lastFrameTime;
    
    // 控制游戏速度
    if (deltaTime > gameSpeed) {
        lastFrameTime = timestamp;
        
        // 更新方向
        snakeDirection = { ...nextDirection };
        
        // 更新蛇的位置
        moveSnake();
        
        // 检查碰撞
        if (checkCollision()) {
            gameOver();
            return;
        }
        
        // 检查是否吃到普通食物
        if (snake[0].x === food.x && snake[0].y === food.y) {
            score++;
            scoreElement.textContent = score;
            
            // 更新最高分
            if (score > highScore) {
                highScore = score;
                localStorage.setItem('snakeHighScore', highScore);
                document.getElementById('highScore').textContent = highScore;
            }
            
            // 生成新食物
            generateFood();
            
            // 每5分增加难度
            if (score % 5 === 0 && gameSpeed > 60) {
                gameSpeed -= 10;
            }
            
            // 随机生成特殊食物
            if (Math.random() < 0.3) { // 30%概率
                generateSpecialFood();
            }
            
            // 蛇吃到食物后不会删除尾部，因此会增长
        } 
        // 检查是否吃到特殊食物
        else if (specialFood && snake[0].x === specialFood.x && snake[0].y === specialFood.y) {
            score += 3; // 特殊食物值3分
            scoreElement.textContent = score;
            
            // 更新最高分
            if (score > highScore) {
                highScore = score;
                localStorage.setItem('snakeHighScore', highScore);
                document.getElementById('highScore').textContent = highScore;
            }
            
            specialFood = null;
        } else {
            // 如果没吃到食物，删除尾部
            snake.pop();
        }
        
        // 更新特殊食物计时器
        if (specialFood) {
            specialFoodTimer++;
            if (specialFoodTimer > 50) { // 特殊食物10秒后消失
                specialFood = null;
                specialFoodTimer = 0;
            }
        }
        
        // 绘制游戏
        drawGame();
    }
    
    if (gameRunning) {
        requestAnimationFrame(gameLoop);
    }
}

// 移动蛇
function moveSnake() {
    const head = { ...snake[0] };
    head.x += snakeDirection.x;
    head.y += snakeDirection.y;
    
    // 将新头部添加到蛇的前面
    snake.unshift(head);
}

// 检查碰撞
function checkCollision() {
    const head = snake[0];
    
    // 检查是否撞墙
    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        return true;
    }
    
    // 检查是否撞到自己
    for (let i = 1; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            return true;
        }
    }
    
    return false;
}

// 生成普通食物
function generateFood() {
    // 确保食物不会生成在蛇身上或特殊食物上
    let newFood;
    do {
        newFood = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount)
        };
    } while (
        snake.some(segment => segment.x === newFood.x && segment.y === newFood.y) ||
        (specialFood && specialFood.x === newFood.x && specialFood.y === newFood.y)
    );
    
    food = newFood;
}

// 生成特殊食物
function generateSpecialFood() {
    // 确保特殊食物不会生成在蛇身上或普通食物上
    let newSpecialFood;
    do {
        newSpecialFood = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount)
        };
    } while (
        snake.some(segment => segment.x === newSpecialFood.x && segment.y === newSpecialFood.y) ||
        (food.x === newSpecialFood.x && food.y === newSpecialFood.y)
    );
    
    specialFood = newSpecialFood;
    specialFoodTimer = 0;
}

// 绘制游戏
function drawGame() {
    // 清空Canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 绘制网格背景
    drawGrid();
    
    // 绘制蛇
    drawSnake();
    
    // 绘制食物
    drawFood();
    
    // 绘制特殊食物
    if (specialFood) {
        drawSpecialFood();
    }
    
    // 如果游戏暂停，显示暂停信息
    if (gamePaused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = 'white';
        ctx.font = '30px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('游戏暂停', canvas.width / 2, canvas.height / 2);
        
        ctx.font = '20px Arial';
        ctx.fillText('按P键继续', canvas.width / 2, canvas.height / 2 + 30);
    }
    
    // 如果游戏结束，显示游戏结束信息
    if (!gameRunning) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = 'white';
        ctx.font = 'bold 30px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('游戏结束', canvas.width / 2, canvas.height / 2 - 50);
        
        ctx.font = '24px Arial';
        ctx.fillText(`最终分数: ${score}`, canvas.width / 2, canvas.height / 2 - 10);
        
        if (score === highScore && score > 0) {
            ctx.fillStyle = '#f1c40f';
            ctx.font = 'bold 22px Arial';
            ctx.fillText('新纪录！', canvas.width / 2, canvas.height / 2 + 20);
        }
        
        ctx.fillStyle = 'white';
        ctx.font = '20px Arial';
        ctx.fillText('按空格键重新开始', canvas.width / 2, canvas.height / 2 + 50);
    }
}

// 绘制网格背景
function drawGrid() {
    ctx.strokeStyle = 'rgba(52, 73, 94, 0.1)';
    ctx.lineWidth = 0.5;
    
    // 绘制垂直线
    for (let x = 0; x <= canvas.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    
    // 绘制水平线
    for (let y = 0; y <= canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
}

// 绘制蛇
function drawSnake() {
    snake.forEach((segment, index) => {
        // 头部特殊样式
        if (index === 0) {
            ctx.fillStyle = colors.snake.head;
            // 添加圆角
            ctx.beginPath();
            ctx.roundRect(
                segment.x * gridSize,
                segment.y * gridSize,
                gridSize - 1,
                gridSize - 1,
                5
            );
            ctx.fill();
            
            // 添加眼睛
            ctx.fillStyle = 'white';
            const eyeSize = 3;
            // 根据蛇的方向调整眼睛位置
            if (snakeDirection.x === 1) { // 向右
                ctx.beginPath();
                ctx.arc(
                    segment.x * gridSize + gridSize - 6,
                    segment.y * gridSize + 5,
                    eyeSize,
                    0,
                    Math.PI * 2
                );
                ctx.arc(
                    segment.x * gridSize + gridSize - 6,
                    segment.y * gridSize + gridSize - 5,
                    eyeSize,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            } else if (snakeDirection.x === -1) { // 向左
                ctx.beginPath();
                ctx.arc(
                    segment.x * gridSize + 6,
                    segment.y * gridSize + 5,
                    eyeSize,
                    0,
                    Math.PI * 2
                );
                ctx.arc(
                    segment.x * gridSize + 6,
                    segment.y * gridSize + gridSize - 5,
                    eyeSize,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            } else if (snakeDirection.y === -1) { // 向上
                ctx.beginPath();
                ctx.arc(
                    segment.x * gridSize + 5,
                    segment.y * gridSize + 6,
                    eyeSize,
                    0,
                    Math.PI * 2
                );
                ctx.arc(
                    segment.x * gridSize + gridSize - 5,
                    segment.y * gridSize + 6,
                    eyeSize,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            } else if (snakeDirection.y === 1) { // 向下
                ctx.beginPath();
                ctx.arc(
                    segment.x * gridSize + 5,
                    segment.y * gridSize + gridSize - 6,
                    eyeSize,
                    0,
                    Math.PI * 2
                );
                ctx.arc(
                    segment.x * gridSize + gridSize - 5,
                    segment.y * gridSize + gridSize - 6,
                    eyeSize,
                    0,
                    Math.PI * 2
                );
                ctx.fill();
            }
        } else {
            // 身体部分，使用渐变色
            const gradient = ctx.createLinearGradient(
                segment.x * gridSize,
                segment.y * gridSize,
                segment.x * gridSize + gridSize,
                segment.y * gridSize + gridSize
            );
            
            // 根据位置调整颜色，形成渐变效果
            const colorIndex = Math.min(index % 2, 1);
            gradient.addColorStop(0, colors.snake.gradient[colorIndex]);
            gradient.addColorStop(1, colors.snake.body);
            
            ctx.fillStyle = gradient;
            ctx.fillRect(
                segment.x * gridSize,
                segment.y * gridSize,
                gridSize - 1,
                gridSize - 1
            );
        }
    });
}

// 绘制普通食物
function drawFood() {
    // 食物闪烁效果
    ctx.fillStyle = foodBlinkState ? colors.food.primary : colors.food.blink;
    
    // 绘制圆形食物
    ctx.beginPath();
    ctx.arc(
        food.x * gridSize + gridSize / 2,
        food.y * gridSize + gridSize / 2,
        (gridSize - 3) / 2,
        0,
        Math.PI * 2
    );
    ctx.fill();
}

// 绘制特殊食物
function drawSpecialFood() {
    // 特殊食物脉冲效果
    const pulseFactor = 1 + 0.2 * Math.sin(specialFoodTimer * 0.1);
    const radius = (gridSize - 3) / 2 * pulseFactor;
    
    // 绘制金色星星形状的特殊食物
    ctx.fillStyle = '#f1c40f';
    ctx.beginPath();
    const centerX = specialFood.x * gridSize + gridSize / 2;
    const centerY = specialFood.y * gridSize + gridSize / 2;
    
    for (let i = 0; i < 5; i++) {
        const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const x = centerX + radius * Math.cos(angle);
        const y = centerY + radius * Math.sin(angle);
        
        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
        
        // 内部点
        const innerAngle = angle + Math.PI / 5;
        const innerX = centerX + (radius / 2) * Math.cos(innerAngle);
        const innerY = centerY + (radius / 2) * Math.sin(innerAngle);
        ctx.lineTo(innerX, innerY);
    }
    
    ctx.closePath();
    ctx.fill();
}

// 游戏结束
function gameOver() {
    gameRunning = false;
    clearInterval(gameInterval);
    drawGame(); // 重绘以显示游戏结束信息
}

// 处理键盘输入
function handleKeyDown(e) {
    // 防止页面滚动
    if ([37, 38, 39, 40, 32, 65, 68, 83, 87, 80].includes(e.keyCode)) {
        e.preventDefault();
    }
    
    // 暂停/继续游戏
    if (e.keyCode === 80 && gameRunning) { // P键
        gamePaused = !gamePaused;
        drawGame();
        return;
    }
    
    // 如果游戏暂停，忽略方向键输入
    if (gamePaused) return;
    
    // 根据按键设置方向
    switch (e.keyCode) {
        case 37: // 左箭头
        case 65: // A键
            if (snakeDirection.x !== 1) { // 不能直接向左移动（如果当前向右移动）
                nextDirection = { x: -1, y: 0 };
            }
            break;
        case 38: // 上箭头
        case 87: // W键
            if (snakeDirection.y !== 1) { // 不能直接向上移动（如果当前向下移动）
                nextDirection = { x: 0, y: -1 };
            }
            break;
        case 39: // 右箭头
        case 68: // D键
            if (snakeDirection.x !== -1) { // 不能直接向右移动（如果当前向左移动）
                nextDirection = { x: 1, y: 0 };
            }
            break;
        case 40: // 下箭头
        case 83: // S键
            if (snakeDirection.y !== -1) { // 不能直接向下移动（如果当前向上移动）
                nextDirection = { x: 0, y: 1 };
            }
            break;
        case 32: // 空格键
            initGame();
            break;
    }
}

// 添加触摸支持
function setupTouchControls() {
    const gameInfoDiv = document.querySelector('.game-info');
    const controlsDiv = document.createElement('div');
    controlsDiv.className = 'controls';
    
    const btnUp = document.createElement('button');
    btnUp.className = 'control-btn';
    btnUp.textContent = '↑';
    btnUp.onclick = () => {
        if (!gamePaused && snakeDirection.y !== 1) {
            nextDirection = { x: 0, y: -1 };
        }
    };
    
    const btnLeft = document.createElement('button');
    btnLeft.className = 'control-btn';
    btnLeft.textContent = '←';
    btnLeft.onclick = () => {
        if (!gamePaused && snakeDirection.x !== 1) {
            nextDirection = { x: -1, y: 0 };
        }
    };
    
    const btnRight = document.createElement('button');
    btnRight.className = 'control-btn';
    btnRight.textContent = '→';
    btnRight.onclick = () => {
        if (!gamePaused && snakeDirection.x !== -1) {
            nextDirection = { x: 1, y: 0 };
        }
    };
    
    const btnDown = document.createElement('button');
    btnDown.className = 'control-btn';
    btnDown.textContent = '↓';
    btnDown.onclick = () => {
        if (!gamePaused && snakeDirection.y !== -1) {
            nextDirection = { x: 0, y: 1 };
        }
    };
    
    const btnPause = document.createElement('button');
    btnPause.className = 'control-btn';
    btnPause.textContent = '暂停';
    btnPause.onclick = () => {
        if (gameRunning) {
            gamePaused = !gamePaused;
            btnPause.textContent = gamePaused ? '继续' : '暂停';
            drawGame();
        }
    };
    
    const btnRestart = document.createElement('button');
    btnRestart.className = 'control-btn';
    btnRestart.textContent = '重新开始';
    btnRestart.onclick = initGame;
    
    // 布局控制按钮
    const directionContainer = document.createElement('div');
    directionContainer.style.display = 'inline-block';
    directionContainer.style.textAlign = 'center';
    
    const topRow = document.createElement('div');
    topRow.appendChild(btnUp);
    
    const middleRow = document.createElement('div');
    middleRow.appendChild(btnLeft);
    middleRow.appendChild(btnRight);
    middleRow.appendChild(btnDown);
    
    directionContainer.appendChild(topRow);
    directionContainer.appendChild(middleRow);
    
    controlsDiv.appendChild(directionContainer);
    controlsDiv.appendChild(btnPause);
    controlsDiv.appendChild(btnRestart);
    
    gameInfoDiv.appendChild(controlsDiv);
}

// 添加页面可见性变化时暂停游戏
function setupVisibilityChangeHandler() {
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && gameRunning && !gamePaused) {
            gamePaused = true;
            drawGame();
        }
    });
}

// 游戏结束
function gameOver() {
    gameRunning = false;
    clearInterval(foodBlinkInterval);
    
    // 检查是否打破最高分
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('snakeHighScore', highScore);
        document.getElementById('highScore').textContent = highScore;
    }
    
    drawGame(); // 重绘以显示游戏结束信息
}

// 监听键盘事件
document.addEventListener('keydown', handleKeyDown);

// 添加触摸控制
window.addEventListener('load', () => {
    // 初始化游戏
    initGame();
    
    // 设置触摸控制
    setupTouchControls();
    
    // 设置页面可见性变化处理
    setupVisibilityChangeHandler();
    
    // 调整窗口大小时重新计算
    window.addEventListener('resize', () => {
        // 可以在这里添加响应式处理
    });
});