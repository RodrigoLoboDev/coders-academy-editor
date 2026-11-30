// Margen mínimo (px) entre el borde del panel abierto y el bloque más a la izquierda.
const VISIBLE_MARGIN_PX = 10;

/**
 * 29/11/2026 — panel de bloques (flyout) plegable: clickear la categoría que ya está seleccionada
 * (ej. "Movimiento") oculta el panel de bloques y deja ese ancho (~250px) para el código; clickear
 * cualquier categoría lo vuelve a mostrar. Pensado para netbooks (1366×768), donde el área de
 * trabajo es chica. Mientras está plegado queda la columna de categorías (~80px) y nada más.
 *
 * Se aplica como parche de runtime sobre `ScratchBlocks.Toolbox` (no se toca node_modules), igual
 * que los demás parches de lib/blocks.js, y hay que instalarlo una sola vez.
 *
 * Cómo funciona: scratch-blocks reserva el ancho del toolbox (`Toolbox.width` = categorías + flyout)
 * para calcular dónde empieza el área de trabajo. Plegar = achicar `width` al de las categorías,
 * esconder el flyout con `visibility: hidden` (NO `hide()`: eso borra los bloques del flyout) y pedir
 * `workspace.resize()`. Para que el código del alumno no "salte" en pantalla, se compensa el
 * desplazamiento horizontal del área de trabajo con el mismo ancho que se ganó o perdió.
 *
 * @param {ScratchBlocks} ScratchBlocks - la librería ya cargada.
 */
export default function installCollapsibleFlyout (ScratchBlocks) {
    const Toolbox = ScratchBlocks.Toolbox;
    if (Toolbox.prototype.setFlyoutCollapsed) return;

    Toolbox.prototype.isFlyoutCollapsed = function () {
        return Boolean(this.flyoutCollapsed_);
    };

    // Ayuda al pasar el mouse por la categoría elegida: avisa que se puede ocultar/mostrar el panel
    // (junto con el chevroncito de gui.css). Se llama al elegir categoría y al plegar/abrir.
    Toolbox.prototype.updateCategoryHints = function () {
        if (!this.categoryMenu_) return;
        const hint = this.isFlyoutCollapsed() ?
            'Tocá para mostrar los bloques' :
            'Tocá de nuevo para ocultar los bloques';
        this.categoryMenu_.categories_.forEach(category => {
            if (category.item_) category.item_.title = category === this.selectedItem_ ? hint : '';
        });
    };

    Toolbox.prototype.setFlyoutCollapsed = function (collapsed) {
        if (collapsed === this.isFlyoutCollapsed()) return;
        const flyout = this.flyout_;
        const workspace = this.workspace_;
        // Ancho "abierto": el que tenga el toolbox la primera vez que se pliega (330 = 250 de flyout
        // + 80 de categorías, ver el parche de `Toolbox.prototype.width` en lib/blocks.js).
        if (typeof this.expandedWidth_ === 'undefined') this.expandedWidth_ = this.width;
        const newWidth = collapsed ? this.expandedWidth_ - flyout.getWidth() : this.expandedWidth_;
        const deltaX = this.width - newWidth;

        this.flyoutCollapsed_ = collapsed;
        this.width = newWidth;
        // gui.css dibuja el chevroncito de la categoría elegida (‹ abierto, › plegado) según esta clase.
        this.HtmlDiv.classList.toggle('coders-flyout-collapsed', collapsed);
        this.updateCategoryHints();
        flyout.svgGroup_.style.visibility = collapsed ? 'hidden' : '';
        workspace.resize();

        // Mantiene el código en el mismo lugar de la pantalla: al plegar el área de trabajo gana
        // `deltaX` px a la izquierda; al abrir los pierde.
        let shiftX = deltaX;

        // Al abrir, el panel tapa la franja de la izquierda: un bloque que el alumno dejó ahí con el
        // panel plegado quedaría escondido detrás (parecería que desapareció). Si hay alguno, se corre
        // el área de trabajo lo justo para que el bloque más a la izquierda quede visible.
        if (!collapsed) {
            const minLeft = workspace.getTopBlocks(false)
                .reduce((min, block) => Math.min(min, block.getRelativeToSurfaceXY().x), Infinity);
            if (minLeft !== Infinity) {
                const leftOnScreen = (workspace.scrollX + shiftX) + (minLeft * workspace.scale);
                if (leftOnScreen < VISIBLE_MARGIN_PX) shiftX += VISIBLE_MARGIN_PX - leftOnScreen;
            }
        }

        workspace.scrollX += shiftX;
        workspace.translate(workspace.scrollX, workspace.scrollY);
        if (workspace.scrollbar) workspace.scrollbar.resize();
    };

    // Mismo handler que el original (mouseup sobre la categoría), con el interruptor:
    //  - panel plegado          → se abre mostrando esa categoría;
    //  - categoría ya elegida   → se pliega;
    //  - otra categoría         → se muestra esa (comportamiento de siempre).
    Toolbox.prototype.setSelectedItemFactory = function (item) {
        // `this` es el toolbox: scratch-blocks llama al handler con bindEvent_(elemento, evento, toolbox, fn).
        /* eslint-disable no-invalid-this */
        return function () {
            if (this.workspace_.isDragging()) return;
            if (this.isFlyoutCollapsed()) {
                this.setFlyoutCollapsed(false);
                this.setSelectedItem(item);
            } else if (this.selectedItem_ === item) {
                this.setFlyoutCollapsed(true);
            } else {
                this.setSelectedItem(item);
            }
            ScratchBlocks.Touch.clearTouchIdentifier();
        };
        /* eslint-enable no-invalid-this */
    };
}
