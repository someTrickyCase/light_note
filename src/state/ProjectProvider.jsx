import {
	createContext,
	useContext,
	useEffect,
	useReducer,
	useRef,
	useState,
} from "react";
import { projectReducer } from "./reducer.js";
import { storage } from "./storage.js";
import { emptyProject } from "./model.js";

const ProjectContext = createContext(null);
const DispatchContext = createContext(null);
const LoadingContext = createContext(false);

const emptyProjectPlaceholder = emptyProject();

export function ProjectProvider({ children }) {
	const [project, dispatch] = useReducer(projectReducer, null, () => null);
	const [ready, setReady] = useState(false);

	useEffect(() => {
		let alive = true;
		storage.load().then((loaded) => {
			if (!alive) { return; }
			dispatch({ type: "REPLACE", project: loaded });
			setReady(true);
		});
		return () => { alive = false; };
	}, []);

	const skipFirstSave = useRef(true);
	useEffect(() => {
		if (!ready) { return; }
		if (skipFirstSave.current) {
			skipFirstSave.current = false;
			return;
		}
		storage.save(project);
	}, [project, ready]);

	return (
		<LoadingContext.Provider value={!ready}>
			<ProjectContext.Provider value={project}>
				<DispatchContext.Provider value={dispatch}>
					{children}
				</DispatchContext.Provider>
			</ProjectContext.Provider>
		</LoadingContext.Provider>
	);
}

export const useProject = () =>
	useContext(ProjectContext) || emptyProjectPlaceholder;

export const useDispatch = () => useContext(DispatchContext);
export const useProjectLoading = () => useContext(LoadingContext);
