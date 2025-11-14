class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
        this.player = null;
        this.cursors = null;
        this.spacebar = null;
        this.ground = null;
        this.obstacles = null;
        this.score = 0;
        this.scoreText = null;
        this.gameSpeed = 300;
        this.isGameOver = false;
        this.playerState = 'running'; // running, jumping

        // 定義所有障礙物類型
        this.obstacleTypes = [
            { key: 'obs_40_40', width: 40, height: 40 },
            { key: 'obs_40_70', width: 40, height: 70 },
            { key: 'obs_60_40', width: 60, height: 40 },
            { key: 'obs_30_60', width: 30, height: 60 }
        ];
    }

    preload() {
        // 目前無外部資源需預載
    }

    create() {
        this.isGameOver = false;
        this.score = 0;
        this.gameSpeed = 300;
        this.playerState = 'running';

        // 設定背景
        this.cameras.main.setBackgroundColor('#1c1c2d');

        // 預先建立障礙物紋理
        this.makeObstacleTextures();

        // 建立地面
        this.ground = this.add.rectangle(0, this.scale.height - 20, this.scale.width, 40, 0x00ffff).setOrigin(0);
        this.physics.add.existing(this.ground, true);

        // 建立玩家 (剪影風格的矩形)
        this.player = this.add.rectangle(150, this.scale.height - 100, 50, 100, 0xff00ff);
        this.physics.add.existing(this.player);
        this.player.body.setGravityY(500);
        this.player.body.setCollideWorldBounds(true);
        this.player.body.setSize(50, 100).setOffset(0, 0);

        // 碰撞設定
        this.physics.add.collider(this.player, this.ground);

        // 設定輸入
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spacebar = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

        // 建立障礙物群組
        this.obstacles = this.physics.add.group();

        // 計分板
        this.scoreText = this.add.text(16, 16, 'Score: 0', { fontSize: '32px', fill: '#00ffff', fontStyle: 'bold' });

        // 首次產生障礙物，之後會由 spawnObstacle 函式循環呼叫
        this.time.addEvent({
            delay: 1500,
            callback: this.spawnObstacle,
            callbackScope: this,
            loop: false
        });

        // 碰撞處理
        this.physics.add.overlap(this.player, this.obstacles, this.gameOver, null, this);
    }

    update() {
        if (this.isGameOver) {
            return;
        }

        const onGround = this.player.body.touching.down;

        // State machine logic
        switch (this.playerState) {
            case 'running':
                // Transition to jumping
                if ((this.cursors.up.isDown || this.spacebar.isDown) && onGround) {
                    this.player.body.setVelocityY(-550);
                    this.playerState = 'jumping';
                }
                break;

            case 'jumping':
                // Handle fast fall
                if (this.cursors.down.isDown) {
                    this.player.body.setVelocityY(800);
                }
                
                // Transition back to running when landed
                if (onGround) {
                    this.playerState = 'running';
                }
                break;
        }

        // Score and speed
        this.score += 1;
        this.scoreText.setText('Score: ' + this.score);
        this.gameSpeed = 300 + Math.floor(this.score / 100);
    }

    makeObstacleTextures() {
        this.obstacleTypes.forEach(type => {
            const graphics = this.add.graphics();
            graphics.fillStyle(0x00ffff, 1);
            graphics.fillRect(0, 0, type.width, type.height);
            graphics.generateTexture(type.key, type.width, type.height);
            graphics.destroy();
        });
    }

    spawnObstacle() {
        if (this.isGameOver) return;

        // --- 隨機選擇障礙物類型 (寬度和高度) ---
        const obstacleType = Phaser.Utils.Array.GetRandom(this.obstacleTypes);
        
        const yPos = this.scale.height - 20 - (obstacleType.height / 2);

        const obstacle = this.obstacles.create(this.scale.width + 100, yPos, obstacleType.key);

        if (!obstacle) return;

        obstacle.body.setImmovable(true);
        obstacle.body.setVelocityX(-this.gameSpeed);
        obstacle.body.allowGravity = false;

        // 清理螢幕外的障礙物
        this.time.addEvent({
            delay: 7000,
            callback: () => {
                if (obstacle && obstacle.x < -100) {
                    obstacle.destroy();
                }
            },
            loop: false
        });

        // --- 隨機頻率 ---
        // 在隨機延遲後，再次呼叫自身以產生下一個障礙物
        this.time.addEvent({
            delay: Phaser.Math.Between(1200, 2500),
            callback: this.spawnObstacle,
            callbackScope: this,
            loop: false
        });
    }

    gameOver() {
        if (this.isGameOver) {
            return;
        }
        this.isGameOver = true;
        this.physics.pause();
        this.player.setTint(0xff0000);

        // 顯示 GAME OVER
        this.add.text(this.scale.width / 2, this.scale.height / 2 - 50, 'GAME OVER', { 
            fontSize: '64px', 
            fill: '#ff0000', 
            fontStyle: 'bold' 
        }).setOrigin(0.5);

        // 顯示重新開始提示
        this.add.text(this.scale.width / 2, this.scale.height / 2 + 50, '點擊螢幕或按下空白鍵以重新開始', { 
            fontSize: '32px', 
            fill: '#00ffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // 監聽滑鼠點擊或空白鍵事件來重新開始
        this.input.once('pointerdown', () => {
            this.scene.restart();
        });
        this.input.keyboard.once('keydown-SPACE', () => {
            this.scene.restart();
        });
    }
}
