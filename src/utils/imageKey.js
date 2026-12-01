export const imageKey = {
	photo: (id) => `photo:${id}`,
	plot: (which) => `plot:${which}`,
	logo: "logo",
	department: (department, list, id) => `${department}.${list}:${id}`,
};
