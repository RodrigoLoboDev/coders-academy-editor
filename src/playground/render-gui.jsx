import React, {useCallback, useEffect, useRef, useState} from 'react';
import ReactDOM from 'react-dom';
import PropTypes from 'prop-types';
import {connect} from 'react-redux';
import {BrowserRouter, Routes, Route, Navigate, useNavigate, useParams} from 'react-router-dom';

import AppStateHOC from '../lib/app-state-hoc.jsx';
import GUI from '../containers/gui.jsx';
import log from '../lib/log.js';
import saveThumbnailToServer from '../lib/save-thumbnail-to-server';
import storage from '../lib/storage';
import {LoadingState, LoadingStates} from '../reducers/project-state';
import AccessGate from '../components/access-gate/access-gate.jsx';
import ProjectPicker from '../components/project-picker/project-picker.jsx';
import TemplatePicker from '../components/template-picker/template-picker.jsx';
import BlockPicker from '../components/block-picker/block-picker.jsx';
import PublicPlayer from '../components/public-player/public-player.jsx';
import Divider from '../components/divider/divider.jsx';
import TaskMission from '../components/task-mission/task-mission.jsx';
import ExitEditorGuard from '../components/exit-editor-guard/exit-editor-guard.jsx';
import SettingsMenu from '../components/settings-menu/settings-menu.jsx';
import SaveToast from '../components/save-toast/save-toast.jsx';
import fetchSharedScratchAssets from '../lib/fetch-shared-scratch-assets';
import getArmedBlocks from '../lib/armed-blocks';
import countPendingTasks from '../lib/assigned-tasks';
import {hasTaskContent} from '../lib/task-mission';
import saveBlockConfig, {fetchBlockConfig} from '../lib/save-block-config';
import {clearCodeSession, codeSessionMsRemaining} from '../lib/editor-access-code-session';

// Sesión 34 — reusa las clases ya definidas en menu-bar.css (mismo look que el botón Tutoriales:
// menuBarItem/hoverable/helpIcon, y el separador punteado blanco entre el título de proyecto y
// Tutoriales) en vez de duplicar esos estilos acá — el nombre físico de la clase es el mismo sin
// importar desde qué archivo se importe el módulo CSS.
import menuBarStyles from '../components/menu-bar/menu-bar.css';
import settingsMenuStyles from '../components/settings-menu/settings-menu.css';

// Sobrevive un refresh accidental de la página sin perder al alumno ya identificado (el código de
// acceso ya se guarda aparte, ver access-gate.jsx) — se borra solo al cerrar la pestaña/navegador,
// mismo criterio de "barrera de sesión, no de seguridad" que el resto del flujo de acceso.
const STUDENT_SESSION_KEY = 'ca_editor_student';
// 13/08/2026 — cambia de sessionStorage a localStorage a pedido del usuario: el docente quiere
// apagar la netbook, prenderla al otro día y seguir en sus plantillas sin loguearse de nuevo. El
// JWT (apps/api, JwtModule.register signOptions.expiresIn: '7d') ya da margen de sobra para eso.
// Trade-off real, aceptado a propósito: en una compu compartida del aula, cualquiera que abra
// crear.codersacademy.com.ar en esa misma netbook dentro de esos 7 días entra directo a "Mis
// plantillas" del docente, hasta que alguien cierre sesión a mano ("Cerrar sesión" o la "✕" de
// TemplatePicker, los dos siguen limpiando la sesión igual que antes). Antes (Fase 4) era
// sessionStorage justamente para evitar esto — se revierte esa decisión con este cambio.
const TEACHER_SESSION_KEY = 'ca_editor_teacher';

// JWT sin verificar firma (no hace falta — solo se usa para decidir localmente si conviene
// mostrarle al docente el picker directo o mandarlo a loguearse de nuevo; cualquier request real a
// la API igual pasa por el JwtStrategy del backend, que si acepta el token es porque es válido de
// verdad). Si el token viene raro/corrupto, se lo trata como vencido en vez de romper.
const decodeJwtExpiryMs = token => {
    try {
        const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
    } catch {
        return null;
    }
};

const readStoredStudent = () => {
    try {
        const raw = sessionStorage.getItem(STUDENT_SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
};

const readStoredTeacher = () => {
    try {
        const raw = localStorage.getItem(TEACHER_SESSION_KEY);
        if (!raw) return null;
        const teacher = JSON.parse(raw);
        const expiresAt = decodeJwtExpiryMs(teacher.token);
        if (expiresAt !== null && expiresAt <= Date.now()) {
            localStorage.removeItem(TEACHER_SESSION_KEY);
            return null;
        }
        return teacher;
    } catch {
        return null;
    }
};

const onClickLogo = () => {};

const handleTelemetryModalCancel = () => {
    log('User canceled telemetry modal');
};

const handleTelemetryModalOptIn = () => {
    log('User opted into telemetry');
};

const handleTelemetryModalOptOut = () => {
    log('User opted out of telemetry');
};

// Sesión 32 — nombre del alumno/docente + acciones de sesión vive DENTRO de la barra del editor
// (prop `rightContent` de <WrappedGui>, ver menu-bar.jsx) en vez de flotar como badge fuera de
// ella. La barra tiene texto blanco siempre (`.menu-bar { color: $ui-white }` en menu-bar.css),
// en los dos temas — a diferencia del badge flotante viejo, acá no hace falta condicionar el color
// según `isDarkMode()`.
const sessionInfoStyle = {
    display: 'flex',
    alignItems: 'center',
    padding: '0 12px',
    fontSize: '0.8rem',
    color: '#ffffff',
    whiteSpace: 'nowrap'
};

// Sesión 34 — nombre del alumno/docente/admin al mismo tamaño y grosor que el wordmark "Coders
// Academy | Editor" del logo (menu-bar/coders-logo.svg: font-size 17, font-weight 700 — 17px con
// raíz de 16px por default, sin ningún override en este repo, ≈ 1.0625rem).
const sessionNameStyle = {
    fontSize: '1.0625rem',
    fontWeight: 700
};

const sessionButtonStyle = {
    marginLeft: 10,
    background: 'none',
    border: 'none',
    color: '#ffffff',
    textDecoration: 'underline',
    cursor: 'pointer',
    fontSize: '0.8rem',
    padding: 0
};

// Bloque B (paso 3) — chip de la barra que avisa que la paleta se está viendo como la ve el alumno, y
// aviso corto si no se pudo actualizar el config de bloques después de guardar la plantilla.
const previewChipStyle = {
    marginRight: 10,
    padding: '4px 10px',
    background: '#ffb02e',
    border: 'none',
    borderRadius: 999,
    color: '#1A1A2E',
    cursor: 'pointer',
    fontSize: '0.8rem',
    fontWeight: 700
};

// Botón "Tareas" de la barra del alumno (acceso rápido a las tareas asignadas) y su distintivo con la
// cantidad de tareas sin empezar.
const tasksButtonStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    marginRight: 10,
    padding: '4px 10px',
    background: 'rgba(255, 255, 255, 0.12)',
    border: '1px solid rgba(255, 255, 255, 0.35)',
    borderRadius: 999,
    color: '#ffffff',
    cursor: 'pointer',
    fontSize: '0.8rem',
    fontWeight: 700
};

const tasksBadgeStyle = {
    minWidth: 18,
    padding: '0 5px',
    background: '#ffb02e',
    borderRadius: 999,
    color: '#1A1A2E',
    fontSize: '0.72rem',
    lineHeight: '18px',
    textAlign: 'center'
};

const blockNoticeStyle = {
    marginRight: 10,
    color: '#fecdd3',
    fontSize: '0.8rem'
};

// Sesión 33 — routing real con react-router (docs/scratch-editor-integration.md, monorepo
// privado). Antes todo el flujo (AccessGate → picker → editor) era una state machine adentro de
// un solo componente, sin tocar nunca la URL — el navegador siempre mostraba
// crear.codersacademy.com.ar sin importar la pantalla. Ahora cada pantalla tiene su propia ruta:
// no cambia la lógica de sesión (alumno en sessionStorage, docente en localStorage desde
// 13/08/2026 — ver TEACHER_SESSION_KEY), solo se le suma una URL real por encima — permite
// compartir/recargar en la pantalla en la que estás y usar
// atrás/adelante del navegador. El catch-all de Vercel (vercel.json) y `historyApiFallback` del
// dev server (webpack.config.js) ya cubrían esto de antes, no hizo falta tocar infra.
// 14/08/2026 — PATHS.templates (/docente/plantillas) Y PATHS.projects (/proyectos) se sacan: ni
// "Mis plantillas" ni "Mis Proyectos" son rutas propias ya — las dos son modales superpuestos al
// editor (ver "Ajustes" en TeacherEditorRoute/StudentEditorRoute) — no hay ningún otro lado del
// código que necesite navegar ahí como pantalla completa.
const PATHS = {
    role: '/',
    editor: id => `/editor/${id}`,
    template: id => `/docente/plantilla/${id}`
};

/*
 * 31/08/2026 — bug real encontrado auditando el guardado: el primer guardado de un proyecto/
 * plantilla nunca guardado antes (URL en el sentinela 'nuevo') crea el registro en la API y
 * Redux pasa a tener el id real (loadingState SHOWING_WITH_ID, ver project-state.js DONE_CREATING_NEW),
 * pero la URL del navegador se queda en 'nuevo' — nada la actualizaba. Si el alumno/docente
 * recargaba la página (o volvía a "Editor libre"/"Empezar tarea" y entraba de nuevo) después de
 * ese primer guardado, StudentEditorRoute/TeacherEditorRoute volvían a mapear 'nuevo' al proyecto
 * en blanco de siempre, dejando el que se acababa de guardar huérfano — visible en "Mis
 * Proyectos"/"Mis plantillas", pero invisible desde el editor, un "Proyecto sin título" fantasma
 * más en la lista.
 *
 * Este componente no renderiza nada — vive en `rightContent` (adentro del <Provider> redux
 * interno de GUI, mismo truco que <SaveToast>/<ExitEditorGuard>) solo para reemplazar la URL con
 * `history.replace` apenas Redux confirma que el proyecto que se estaba mostrando sin id pasó a
 * tener uno. `replace` (no `push`) para no ensuciar el historial con una entrada "nuevo" que ya no
 * corresponde a nada.
 *
 * 31/08/2026 — bug real encontrado el mismo día en producción: mirar `isShowingWithId` en general
 * (en vez de la transición puntual "se acaba de crear un proyecto") rompía "Archivo → Nuevo" desde
 * un proyecto YA guardado. `navigate(PATHS.editor('nuevo'))` actualiza la URL de React Router en un
 * render; recién en el siguiente, `ProjectFetcherHOC` reacciona al cambio de prop y despacha
 * `setProjectId('0')`. En el render intermedio, `routeProjectId` ya es 'nuevo' pero Redux todavía
 * no salió del proyecto anterior (`isShowingWithId` sigue `true`, `projectId` es el id viejo) — el
 * efecto de acá disparaba `onSync(idViejo)`, navegando DE VUELTA al proyecto que se estaba
 * cerrando justo cuando el proyecto en blanco empezaba a cargar, dejando la pantalla de carga
 * trabada para siempre. Fix: en vez de un estado general, mirar la transición puntual real
 * (CREATING_NEW → SHOWING_WITH_ID, la única que dispara un id nuevo) con un `ref` al loadingState
 * anterior — ese flujo nunca pasa por CREATING_NEW, así que la carrera ya no puede darse.
 */
const ProjectUrlSyncComponent = ({loadingState, onSync, projectId, routeProjectId}) => {
    const prevLoadingStateRef = useRef(loadingState);
    useEffect(() => {
        const prevLoadingState = prevLoadingStateRef.current;
        prevLoadingStateRef.current = loadingState;
        if (
            routeProjectId === 'nuevo' &&
            prevLoadingState === LoadingState.CREATING_NEW &&
            loadingState === LoadingState.SHOWING_WITH_ID &&
            projectId && projectId !== '0'
        ) {
            onSync(projectId);
        }
    }, [loadingState, onSync, projectId, routeProjectId]);
    return null;
};
ProjectUrlSyncComponent.propTypes = {
    loadingState: PropTypes.oneOf(LoadingStates),
    onSync: PropTypes.func.isRequired,
    projectId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    routeProjectId: PropTypes.string.isRequired
};
const ProjectUrlSync = connect(state => ({
    loadingState: state.scratchGui.projectState.loadingState,
    projectId: state.scratchGui.projectState.projectId
}))(ProjectUrlSyncComponent);

/*
 * Pantalla inicial: si ya hay sesión de alumno o docente guardada (refresh, o volver con
 * atrás/adelante del navegador), redirige directo al editor en vez de mostrar el rol de nuevo.
 * 14/08/2026 — tanto alumno como docente entran siempre a un proyecto/plantilla nuevo en blanco
 * (PATHS.editor('nuevo')/PATHS.template('nuevo')), ya no a un picker primero — mismo destino tanto
 * para el login recién hecho como para volver con una sesión ya guardada. Retomar algo ya
 * guardado se hace desde "Ajustes" dentro del editor (ver sentinela 'nuevo'→'0' en
 * Student/TeacherEditorRoute).
 */
const RoleRoute = () => {
    const navigate = useNavigate();
    const student = readStoredStudent();
    const teacher = readStoredTeacher();

    if (student) return <Navigate replace to={PATHS.editor('nuevo')} />;
    if (teacher) return <Navigate replace to={PATHS.template('nuevo')} />;

    // Fase 6 (punto 2, sesión real por alumno) — `token` ahora es parte de la sesión guardada:
    // AccessGate ya lo pidió (POST /editor-student-auth/:id) antes de llamar acá. Sin este token,
    // StudentOwnershipGuard del lado de la API rechaza todo lo que pegue contra
    // /scratch-projects/:studentId/... aunque el id sea el correcto.
    const handleSelectStudent = (id, firstName, token) => {
        sessionStorage.setItem(STUDENT_SESSION_KEY, JSON.stringify({id, firstName, token}));
        navigate(PATHS.editor('nuevo'));
    };

    const handleTeacherLogin = (token, user) => {
        localStorage.setItem(TEACHER_SESSION_KEY, JSON.stringify({token, name: user.name}));
        storage.setAuthToken(token);
        navigate(PATHS.template('nuevo'));
    };

    return <AccessGate onSelectStudent={handleSelectStudent} onTeacherLogin={handleTeacherLogin} />;
};

/*
 * Guarda de ruta: sin sesión del rol pedido, vuelve a "/" en vez de mostrar la pantalla rota
 * (ej. entrar directo a /editor/xyz por URL sin haber elegido alumno antes).
 */
const RequireStudent = ({children}) => {
    const student = readStoredStudent();
    if (!student) return <Navigate replace to={PATHS.role} />;
    storage.setAuthToken(student.token);
    return children(student);
};

const RequireTeacher = ({children}) => {
    const teacher = readStoredTeacher();
    if (!teacher) return <Navigate replace to={PATHS.role} />;
    storage.setAuthToken(teacher.token);
    return children(teacher);
};

// 14/08/2026 — "Mis Proyectos" dejó de ser una ruta propia (ProjectsRoute, eliminada): ahora es un
// modal que se abre desde "Ajustes" DENTRO del editor, sin navegar a ningún lado — mismo patrón
// que TeacherEditorRoute/"Mis plantillas" (ver ese comentario para el detalle completo del truco
// de montar el modal vía `rightContent`). El alumno entra siempre directo acá
// (PATHS.editor('nuevo'), ver RoleRoute) en vez de a un picker primero.
const StudentEditorRoute = ({WrappedGui}) => {
    const navigate = useNavigate();
    const {projectId} = useParams();
    // Leído directo acá (no del render-prop de RequireStudent más abajo) a propósito: los Hooks de
    // React no pueden vivir adentro de esa callback (RequireStudent hace un return temprano sin
    // alumno, así que los hooks de acá quedarían llamados condicionalmente — "rendered fewer hooks
    // than expected" en cuanto cambiara esa condición). Mismo dato, misma fuente
    // (sessionStorage), solo que leído en el nivel del componente en vez de adentro del guard.
    const student = readStoredStudent();
    // ProjectFetcherHOC (containers/project-fetcher-hoc.jsx) solo despacha setProjectId en su
    // constructor si projectId no es null/undefined/'' — 'nuevo' (nuestro slug de URL para "crear
    // proyecto en blanco") se traduce acá a '0' (defaultProjectId, sentinela hardcodeado en
    // reducers/project-state.js) para que sí dispare esa carga. Mismo id que usaba el viejo
    // HashParserHOC, ver más abajo por qué no se usa ese HOC.
    const effectiveProjectId = projectId === 'nuevo' ? '0' : projectId;
    const apiScratchProjectsHost = student ? `${process.env.API_URL}/scratch-projects/${student.id}` : null;
    const [showProjectsModal, setShowProjectsModal] = useState(false);
    // Acceso rápido a las tareas asignadas (botón "Tareas" de la barra): abre el mismo picker, ya en la pestaña
    // de tareas. El número es el de tareas sin empezar (lib/assigned-tasks.js); se vuelve a pedir al cerrar
    // el picker y al cambiar de proyecto, porque empezar una tarea lo cambia.
    const [projectsTab, setProjectsTab] = useState('projects');
    const [assignedTasks, setAssignedTasks] = useState(null);
    const [studentProjectList, setStudentProjectList] = useState(null);
    const studentId = student ? student.id : null;
    const studentToken = student ? student.token : null;
    useEffect(() => {
        if (!studentId || !studentToken || showProjectsModal) return;
        let cancelled = false;
        const headers = {Authorization: `Bearer ${studentToken}`};
        const load = path => fetch(`${process.env.API_URL}${path}`, {headers})
            .then(response => (response.ok ? response.json() : null))
            .catch(() => null);
        Promise.all([
            load(`/scratch-templates/assigned/${studentId}`),
            load(`/scratch-projects/${studentId}`)
        ]).then(([tasks, projectList]) => {
            if (cancelled) return;
            setAssignedTasks(tasks);
            setStudentProjectList(projectList);
        });
        return () => {
            cancelled = true;
        };
    }, [studentId, studentToken, effectiveProjectId, showProjectsModal]);
    const pendingTasksCount = countPendingTasks(assignedTasks, studentProjectList);
    const handleOpenProjects = useCallback(() => {
        setProjectsTab('projects');
        setShowProjectsModal(true);
    }, []);
    const handleOpenTasks = useCallback(() => {
        setProjectsTab('tasks');
        setShowProjectsModal(true);
    }, []);
    const handleCloseProjects = useCallback(() => setShowProjectsModal(false), []);
    // 15/08/2026 — "Archivo → Nuevo" (menú nativo de scratch-gui) necesita el mismo aviso de
    // cambios sin guardar que ya protege "Nuevo proyecto"/"Cargar proyecto"/"Empezar tarea" del
    // picker — se le pega el click a un botón invisible envuelto en ExitEditorGuard en vez de
    // duplicar su lógica (chequeo de projectChanged, guardar/descartar, vm.stopAll()). Ver
    // onClickNewProject en gui.jsx/menu-bar.jsx para el otro lado de este puente.
    const newProjectTriggerRef = useRef(null);

    // Fase 4 del plan (docs/plan-fases-scratch-plataforma.md, monorepo privado) — fetch propio y
    // liviano (solo metadata, no el projectJson pesado que ya trae fetch-project-from-server.js
    // por su cuenta) para saber si el proyecto abierto viene de una plantilla y armar el botón "Misión" de
    // la barra (antes era una franja fija debajo de la barra). Un proyecto libre (sin sourceTemplateId) o el
    // sentinela '0' de "nuevo en blanco" no muestran el botón.
    const [taskInfo, setTaskInfo] = useState(null);
    // El panel de la misión se abre solo la primera vez que se abre cada tarea en esta pestaña, para que el
    // alumno la lea al empezar; después queda cerrado y el botón lo vuelve a abrir.
    const [missionOpen, setMissionOpen] = useState(false);
    const openedMissionsRef = useRef(new Set());
    const handleToggleMission = useCallback(() => setMissionOpen(open => !open), []);
    const handleCloseMission = useCallback(() => setMissionOpen(false), []);
    // Bloques habilitados de la plantilla de origen (null = proyecto libre, todos los bloques). Se lee en vivo
    // en este mismo fetch: no se copia al proyecto del alumno (ver docs/ROADMAP.md, bloque B).
    const [blockConfig, setBlockConfig] = useState(null);
    useEffect(() => {
        setMissionOpen(false);
        if (!apiScratchProjectsHost || effectiveProjectId === '0') {
            setTaskInfo(null);
            setBlockConfig(null);
            return;
        }
        let cancelled = false;
        fetch(`${apiScratchProjectsHost}/${effectiveProjectId}`, {
            headers: student ? {Authorization: `Bearer ${student.token}`} : {}
        })
            .then(response => (response.ok ? response.json() : null))
            .then(project => {
                if (cancelled) return;
                setTaskInfo(
                    project && project.sourceTemplateId
                        ? {title: project.title, story: project.taskStory, objective: project.taskObjective}
                        : null
                );
                setBlockConfig(project && project.sourceTemplateId ? project.blockConfig || null : null);
                if (
                    project && project.sourceTemplateId &&
                    hasTaskContent({story: project.taskStory, objective: project.taskObjective}) &&
                    !openedMissionsRef.current.has(effectiveProjectId)
                ) {
                    openedMissionsRef.current.add(effectiveProjectId);
                    setMissionOpen(true);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setTaskInfo(null);
                    setBlockConfig(null);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [apiScratchProjectsHost, effectiveProjectId]);

    return (
        <RequireStudent>
            {() => {
                const studentRightContent = (
                    <div style={sessionInfoStyle}>
                        {taskInfo && hasTaskContent(taskInfo) && (
                            <TaskMission
                                isOpen={missionOpen}
                                objective={taskInfo.objective}
                                story={taskInfo.story}
                                title={taskInfo.title}
                                onClose={handleCloseMission}
                                onToggle={handleToggleMission}
                            />
                        )}
                        {assignedTasks && assignedTasks.length > 0 && (
                            <button
                                style={tasksButtonStyle}
                                title={'Tareas asignadas por tu docente'}
                                type="button"
                                onClick={handleOpenTasks}
                            >
                                {'🎯 Tareas'}
                                {pendingTasksCount > 0 && <span style={tasksBadgeStyle}>{pendingTasksCount}</span>}
                            </button>
                        )}
                        <span style={sessionNameStyle}>{student.firstName}</span>
                        <Divider className={menuBarStyles.divider} />
                        <SettingsMenu>
                            <button className={settingsMenuStyles.item} type="button" onClick={handleOpenProjects}>
                                Mis Proyectos
                            </button>
                            <div className={settingsMenuStyles.divider} />
                            <ExitEditorGuard
                                confirmMessage="¿Estás seguro que querés salir?"
                                onExit={() => {
                                    sessionStorage.removeItem(STUDENT_SESSION_KEY);
                                    navigate(PATHS.role);
                                }}
                            >
                                <button className={settingsMenuStyles.item} type="button">
                                    Salir
                                </button>
                            </ExitEditorGuard>
                        </SettingsMenu>
                        <SaveToast />
                        <ProjectUrlSync
                            routeProjectId={projectId}
                            onSync={id => navigate(PATHS.editor(id), {replace: true})}
                        />
                        <ExitEditorGuard onExit={() => navigate(PATHS.editor('nuevo'))}>
                            <button ref={newProjectTriggerRef} style={{display: 'none'}} type="button" />
                        </ExitEditorGuard>
                        {showProjectsModal && (
                            <ProjectPicker
                                studentId={student.id}
                                token={student.token}
                                currentProjectId={effectiveProjectId}
                                initialTab={projectsTab}
                                onClose={handleCloseProjects}
                                onCreateNew={() => {
                                    setShowProjectsModal(false);
                                    navigate(PATHS.editor('nuevo'));
                                }}
                                onSelectProject={id => {
                                    setShowProjectsModal(false);
                                    navigate(PATHS.editor(id));
                                }}
                            />
                        )}
                    </div>
                );

                return (
                    <WrappedGui
                        blockConfig={blockConfig}
                        canEditTitle
                        canSave
                        projectHost={apiScratchProjectsHost}
                        assetHost={apiScratchProjectsHost}
                        projectId={effectiveProjectId}
                        rightContent={studentRightContent}
                        onClickLogo={onClickLogo}
                        onClickNewProject={() => newProjectTriggerRef.current && newProjectTriggerRef.current.click()}
                        onUpdateProjectThumbnail={saveThumbnailToServer}
                    />
                );
            }}
        </RequireStudent>
    );
};

// 14/08/2026 — "Mis plantillas" dejó de ser una ruta propia (TemplatesRoute, eliminada): ahora es
// un modal que se abre desde "Ajustes" DENTRO del editor, sin navegar a ningún lado — el editor
// sigue montado atrás, con su fondo semi-visible (ver template-picker.css). El docente entra
// siempre directo acá (PATHS.template('nuevo'), ver RoleRoute) en vez de a un picker primero;
// "Archivo → Nuevo" del propio editor (mecanismo nativo de scratch-gui) es el único otro punto de
// entrada para arrancar una plantilla adicional sin cerrar sesión.
const TeacherEditorRoute = ({WrappedGui}) => {
    const navigate = useNavigate();
    const {templateId} = useParams();
    // Mismo sentinela que usa StudentEditorRoute para "nuevo" ('0', defaultProjectId en
    // reducers/project-state.js) — carga el proyecto en blanco local de scratch-gui en vez de
    // pedirle uno a la API. La plantilla real recién se crea en el primer guardado real: "Guardar
    // ahora" (link junto al título o menú Archivo) o al salir con cambios sin guardar
    // (ExitEditorGuard). 15/08/2026 — antes también se autoguardaba con blur/Enter en el título
    // (EditorTitleAutosave, eliminado): causaba copias vacías cada vez que se abría un proyecto en
    // blanco después del primero de la sesión (TitledHOC resetea el título a "Proyecto sin
    // título" en cada carga en blanco, y ese reset por sí solo disparaba el autoguardado). El
    // título en sí se sigue escribiendo/mostrando igual (ProjectTitleInput nativo de scratch-gui,
    // sin relación con esto) — para renombrar un proyecto/plantilla ya guardado está el "⋮" →
    // Renombrar de Mis Proyectos/Mis plantillas, no hace falta re-abrirlo para eso.
    const effectiveTemplateId = templateId === 'nuevo' ? '0' : templateId;
    const [showTemplatesModal, setShowTemplatesModal] = useState(false);
    // 15/08/2026 — mismo puente que StudentEditorRoute, ver ese comentario para el detalle
    // completo del porqué (bug de "Archivo → Nuevo" sin aviso de cambios sin guardar).
    const newTemplateTriggerRef = useRef(null);

    // Bloque B (paso 3) — config de bloques habilitados de la plantilla abierta. Se lee de la API al abrir
    // (igual que la franja de tarea en StudentEditorRoute) y se manda con un PATCH aparte: al aplicar en
    // la ventana "Bloques habilitados" y después de cada guardado de la plantilla (onProjectSaved), para
    // recalcular los bloques que ya trae armados. `previewConfig` es la vista "como alumno": reusa la misma
    // prop `blockConfig` que lee el alumno, así el filtro de la paleta es exactamente el mismo.
    const teacherSession = readStoredTeacher();
    const teacherToken = teacherSession ? teacherSession.token : null;
    const [savedBlockConfig, setSavedBlockConfig] = useState(null);
    const [blockConfigReady, setBlockConfigReady] = useState(false);
    const [showBlockPicker, setShowBlockPicker] = useState(false);
    const [previewConfig, setPreviewConfig] = useState(null);
    const [blockNotice, setBlockNotice] = useState(null);
    useEffect(() => {
        setPreviewConfig(null);
        setShowBlockPicker(false);
        setBlockConfigReady(false);
        if (!teacherToken || templateId === 'nuevo') {
            setSavedBlockConfig(null);
            return;
        }
        let cancelled = false;
        fetchBlockConfig(templateId, teacherToken)
            .then(config => {
                if (cancelled) return;
                setSavedBlockConfig(config);
                setBlockConfigReady(true);
            })
            .catch(() => {
                if (cancelled) return;
                setSavedBlockConfig(null);
                setBlockConfigReady(false);
            });
        return () => {
            cancelled = true;
        };
    }, [templateId, teacherToken]);
    useEffect(() => {
        if (!blockNotice) return;
        const timer = setTimeout(() => setBlockNotice(null), 8000);
        return () => clearTimeout(timer);
    }, [blockNotice]);

    const handleApplyBlockConfig = useCallback(config => saveBlockConfig(templateId, config, teacherToken)
        .then(() => {
            setSavedBlockConfig(config);
            setPreviewConfig(null);
        }), [templateId, teacherToken]);
    const handleResetBlockConfig = useCallback(() => saveBlockConfig(templateId, null, teacherToken)
        .then(() => {
            setSavedBlockConfig(null);
            setPreviewConfig(null);
        }), [templateId, teacherToken]);
    const handleProjectSaved = useCallback((savedId, savedVMState) => {
        if (!savedBlockConfig || !teacherToken) return;
        const nextConfig = Object.assign({}, savedBlockConfig, {armedBlocks: getArmedBlocks(savedVMState)});
        saveBlockConfig(savedId, nextConfig, teacherToken)
            .then(() => setSavedBlockConfig(nextConfig))
            .catch(err => {
                log.error(err);
                setBlockNotice(
                    'No se pudieron actualizar los bloques habilitados. ' +
                    'Abrí "Bloques habilitados" y aplicá de nuevo.'
                );
            });
    }, [savedBlockConfig, teacherToken]);
    const handleExitPreview = useCallback(() => setPreviewConfig(null), []);
    const handleOpenBlockPicker = useCallback(() => setShowBlockPicker(true), []);
    const handleCloseBlockPicker = useCallback(() => setShowBlockPicker(false), []);

    return (
        <RequireTeacher>
            {teacher => {
                const apiScratchTemplatesHost = `${process.env.API_URL}/admin/scratch-templates`;
                // El modal de "Mis plantillas" se monta ACÁ (dentro de rightContent, no como
                // hermano de <WrappedGui>) a propósito: rightContent es la única forma de que algo
                // termine dentro del <Provider> redux interno que arma AppStateHOC alrededor de
                // GUI — position:fixed lo hace ver como si cubriera toda la pantalla igual, pero
                // sin eso ExitEditorGuard (usado adentro, al elegir otra plantilla) no encontraría
                // el store y rompería. Mismo truco que ya usa ExitEditorGuard/SaveToast.
                const teacherRightContent = (
                    <div style={sessionInfoStyle}>
                        {blockNotice && <span style={blockNoticeStyle}>{blockNotice}</span>}
                        {previewConfig && (
                            <button
                                style={previewChipStyle}
                                type="button"
                                onClick={handleExitPreview}
                            >
                                {'Vista de alumno · Salir ✕'}
                            </button>
                        )}
                        <span style={sessionNameStyle}>{teacher.name}</span>
                        <Divider className={menuBarStyles.divider} />
                        <SettingsMenu>
                            <button className={settingsMenuStyles.item} type="button" onClick={() => setShowTemplatesModal(true)}>
                                Mis plantillas
                            </button>
                            <button
                                className={settingsMenuStyles.item}
                                disabled={!blockConfigReady}
                                style={blockConfigReady ? null : {opacity: 0.5, cursor: 'default'}}
                                title={blockConfigReady ? null : 'Guardá la plantilla primero'}
                                type="button"
                                onClick={handleOpenBlockPicker}
                            >
                                {'Bloques habilitados'}
                            </button>
                            <div className={settingsMenuStyles.divider} />
                            <ExitEditorGuard
                                confirmMessage="¿Estás seguro que querés cerrar sesión?"
                                onExit={() => {
                                    localStorage.removeItem(TEACHER_SESSION_KEY);
                                    storage.setAuthToken(null);
                                    navigate(PATHS.role);
                                }}
                            >
                                <button className={settingsMenuStyles.item} type="button">
                                    Cerrar sesión
                                </button>
                            </ExitEditorGuard>
                        </SettingsMenu>
                        <SaveToast />
                        <ProjectUrlSync
                            routeProjectId={templateId}
                            onSync={id => navigate(PATHS.template(id), {replace: true})}
                        />
                        <ExitEditorGuard onExit={() => navigate(PATHS.template('nuevo'))}>
                            <button ref={newTemplateTriggerRef} style={{display: 'none'}} type="button" />
                        </ExitEditorGuard>
                        {showBlockPicker && blockConfigReady && (
                            <BlockPicker
                                initialConfig={savedBlockConfig}
                                onApply={handleApplyBlockConfig}
                                onClose={handleCloseBlockPicker}
                                onPreview={setPreviewConfig}
                                onReset={handleResetBlockConfig}
                            />
                        )}
                        {showTemplatesModal && (
                            <TemplatePicker
                                token={teacher.token}
                                onClose={() => setShowTemplatesModal(false)}
                                onSelectTemplate={id => {
                                    setShowTemplatesModal(false);
                                    navigate(PATHS.template(id));
                                }}
                            />
                        )}
                    </div>
                );

                return (
                    <WrappedGui
                        blockConfig={previewConfig}
                        canEditTitle
                        canSave
                        projectHost={apiScratchTemplatesHost}
                        assetHost={apiScratchTemplatesHost}
                        projectId={effectiveTemplateId}
                        rightContent={teacherRightContent}
                        onClickLogo={onClickLogo}
                        onClickNewProject={() => newTemplateTriggerRef.current && newTemplateTriggerRef.current.click()}
                        onProjectSaved={handleProjectSaved}
                        onUpdateProjectThumbnail={saveThumbnailToServer}
                    />
                );
            }}
        </RequireTeacher>
    );
};

const PublicPlayerRoute = ({WrappedGui}) => {
    const {projectId} = useParams();
    return <PublicPlayer WrappedGui={WrappedGui} projectId={projectId} onClickLogo={onClickLogo} />;
};

// Fase 6 del plan (docs/plan-fases-scratch-plataforma.md, monorepo privado) — el código de acceso
// ahora vence de verdad (ver access-gate.jsx). Este componente vive DENTRO del <BrowserRouter>
// (necesita useNavigate) pero fuera de <Routes> — se monta una sola vez, sobrevive a los cambios
// de ruta, y cada `ACCESS_CODE_CHECK_INTERVAL_MS` fija de nuevo cuánto falta. Poll en vez de un
// único setTimeout calculado al montar: así también cubre al alumno que entra DESPUÉS de que este
// componente ya montó (un setTimeout fijo calculado una sola vez, con sessionStorage todavía
// vacío, nunca se reprogramaría solo).
const ACCESS_CODE_CHECK_INTERVAL_MS = 30000;

const AccessCodeWatcher = () => {
    const navigate = useNavigate();
    useEffect(() => {
        const check = () => {
            // El código solo aplica al flujo de alumno — un docente logueado no tiene por qué
            // desconectarse porque en algún momento anterior de esta pestaña haya vencido un
            // código de alumno.
            if (!readStoredStudent()) return;
            const msRemaining = codeSessionMsRemaining();
            if (msRemaining === null || msRemaining > 0) return;
            clearCodeSession();
            sessionStorage.removeItem(STUDENT_SESSION_KEY);
            navigate(PATHS.role, {replace: true});
        };
        check();
        const intervalId = setInterval(check, ACCESS_CODE_CHECK_INTERVAL_MS);
        return () => clearInterval(intervalId);
    }, [navigate]);
    return null;
};

const PlaygroundRouter = ({WrappedGui}) => (
    <BrowserRouter>
        <AccessCodeWatcher />
        <Routes>
            <Route element={<RoleRoute />} path={PATHS.role} />
            <Route element={<StudentEditorRoute WrappedGui={WrappedGui} />} path="/editor/:projectId" />
            <Route element={<TeacherEditorRoute WrappedGui={WrappedGui} />} path="/docente/plantilla/:templateId" />
            <Route element={<PublicPlayerRoute WrappedGui={WrappedGui} />} path="/jugar/:projectId" />
            <Route element={<Navigate replace to={PATHS.role} />} path="*" />
        </Routes>
    </BrowserRouter>
);

/*
 * Render the GUI playground. This is a separate function because importing anything
 * that instantiates the VM causes unsupported browsers to crash
 * {object} appTarget - the DOM element to render to
 */
export default appTarget => {
    GUI.setAppElement(appTarget);

    // Bug real encontrado probando en producción (Fase 4) — un sprite de la biblioteca
    // institucional (SharedScratchAsset, /admin/scratch-assets) que YA viene adentro de una
    // plantilla/proyecto al cargar aparecía como "?" (404 contra assets.scratch.mit.edu). Causa:
    // storage.sharedAssetMap solo se poblaba cuando el alumno/docente ABRÍA el selector de
    // sprites/fondos (sprite-library.jsx/backdrop-library.jsx) — si el proyecto ya trae ese
    // sprite desde el clonado (nunca se abrió el selector en esta sesión), scratch-vm intenta
    // resolverlo y no lo encuentra ni en el mapa propio del proyecto ni en el institucional,
    // cae al CDN real de Scratch (que nunca tuvo este md5) y 404. Se dispara acá, al boot de la
    // app entera (fetchSharedScratchAssets ya se cachea en memoria, así que las llamadas
    // posteriores de esos dos selectores son gratis) — para cuando el proyecto termine de
    // cargar, el mapa institucional ya está listo.
    fetchSharedScratchAssets();

    // Sin HashParserHOC a propósito: ese HOC del fork original lee el id de proyecto del #hash de
    // la URL (mecanismo legacy del playground de scratch-www) y en su componentDidMount despacha
    // "no hay hash, cargá el proyecto en blanco" incondicionalmente — pisando el projectId real que
    // le pasamos por prop justo cuando empieza a cargar. Bug real encontrado en el Paso 2.2: elegir
    // un proyecto ya guardado se quedaba colgado para siempre en "Cargando proyecto"/"Creando el
    // proyecto" superpuestos — nuestro fetch real llegaba bien (sin error de red), pero el reducer
    // de project-state ya había pisado el loadingState a FETCHING_NEW_DEFAULT por el hash vacío, así
    // que el DONE_FETCHING_WITH_ID de nuestro fetch quedaba descartado en silencio. Nuestro propio
    // AccessGate + ProjectPicker + el router (sesión 33) ya cumplen el rol de elegir proyecto por
    // URL — este HOC no aporta nada acá, solo rompe.
    const WrappedGui = AppStateHOC(GUI);

    const scratchDesktopMatches = window.location.href.match(/[?&]isScratchDesktop=([^&]+)/);
    let simulateScratchDesktop;
    if (scratchDesktopMatches) {
        try {
            // parse 'true' into `true`, 'false' into `false`, etc.
            simulateScratchDesktop = JSON.parse(scratchDesktopMatches[1]);
        } catch {
            // it's not JSON so just use the string
            // note that a typo like "falsy" will be treated as true
            simulateScratchDesktop = scratchDesktopMatches[1];
        }
    }

    if (process.env.NODE_ENV === 'production' && typeof window === 'object') {
        // Warn before navigating away
        window.onbeforeunload = () => true;
    }

    ReactDOM.render(
        // important: this is checking whether `simulateScratchDesktop` is truthy, not just defined!
        simulateScratchDesktop ?
            <WrappedGui
                canEditTitle
                isScratchDesktop
                showTelemetryModal
                canSave={false}
                onTelemetryModalCancel={handleTelemetryModalCancel}
                onTelemetryModalOptIn={handleTelemetryModalOptIn}
                onTelemetryModalOptOut={handleTelemetryModalOptOut}
            /> :
            <PlaygroundRouter WrappedGui={WrappedGui} />,
        appTarget);
};
