import { error } from "./../error.ts";
import { interruptSpinner, wait } from "./spinner.ts";
export default {
  getByNameOrCreate: async (api, name)=>{
    const interruptedSpinner = interruptSpinner();
    let org;
    try {
      let spinner = wait(`You have specified the organization ${name}. Fetching details...`).start();
      org = await api.getOrganizationByName(name);
      if (!org) {
        spinner.stop();
        spinner = wait(`Organization '${name}' not found. Creating...`).start();
        org = await api.createOrganization(name);
        spinner.succeed(`Created new organization '${org.name}'.`);
      } else {
        spinner.stop();
      }
    } catch (e) {
      error(e.message);
    }
    interruptedSpinner.resume();
    return org;
  }
};
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbImh0dHBzOi8vanNyLmlvL0BkZW5vL2RlcGxveWN0bC8xLjEyLjAvc3JjL3V0aWxzL29yZ2FuaXphdGlvbi50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBlcnJvciB9IGZyb20gXCIuLy4uL2Vycm9yLnRzXCI7XG5pbXBvcnQgeyBBUEkgfSBmcm9tIFwiLi9hcGkudHNcIjtcbmltcG9ydCB7IE9yZ2FuaXphdGlvbiB9IGZyb20gXCIuL2FwaV90eXBlcy50c1wiO1xuaW1wb3J0IHsgaW50ZXJydXB0U3Bpbm5lciwgd2FpdCB9IGZyb20gXCIuL3NwaW5uZXIudHNcIjtcblxuZXhwb3J0IGRlZmF1bHQge1xuICBnZXRCeU5hbWVPckNyZWF0ZTogYXN5bmMgKFxuICAgIGFwaTogQVBJLFxuICAgIG5hbWU6IHN0cmluZyxcbiAgKTogUHJvbWlzZTxPcmdhbml6YXRpb24+ID0+IHtcbiAgICBjb25zdCBpbnRlcnJ1cHRlZFNwaW5uZXIgPSBpbnRlcnJ1cHRTcGlubmVyKCk7XG4gICAgbGV0IG9yZztcbiAgICB0cnkge1xuICAgICAgbGV0IHNwaW5uZXIgPSB3YWl0KFxuICAgICAgICBgWW91IGhhdmUgc3BlY2lmaWVkIHRoZSBvcmdhbml6YXRpb24gJHtuYW1lfS4gRmV0Y2hpbmcgZGV0YWlscy4uLmAsXG4gICAgICApLnN0YXJ0KCk7XG4gICAgICBvcmcgPSBhd2FpdCBhcGkuZ2V0T3JnYW5pemF0aW9uQnlOYW1lKG5hbWUpO1xuICAgICAgaWYgKCFvcmcpIHtcbiAgICAgICAgc3Bpbm5lci5zdG9wKCk7XG4gICAgICAgIHNwaW5uZXIgPSB3YWl0KFxuICAgICAgICAgIGBPcmdhbml6YXRpb24gJyR7bmFtZX0nIG5vdCBmb3VuZC4gQ3JlYXRpbmcuLi5gLFxuICAgICAgICApLnN0YXJ0KCk7XG4gICAgICAgIG9yZyA9IGF3YWl0IGFwaS5jcmVhdGVPcmdhbml6YXRpb24obmFtZSk7XG4gICAgICAgIHNwaW5uZXIuc3VjY2VlZChgQ3JlYXRlZCBuZXcgb3JnYW5pemF0aW9uICcke29yZyEubmFtZX0nLmApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc3Bpbm5lci5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCAoZSkge1xuICAgICAgZXJyb3IoZS5tZXNzYWdlKTtcbiAgICB9XG4gICAgaW50ZXJydXB0ZWRTcGlubmVyLnJlc3VtZSgpO1xuICAgIHJldHVybiBvcmc7XG4gIH0sXG59O1xuIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFNBQVMsS0FBSyxRQUFRLGdCQUFnQjtBQUd0QyxTQUFTLGdCQUFnQixFQUFFLElBQUksUUFBUSxlQUFlO0FBRXRELGVBQWU7RUFDYixtQkFBbUIsT0FDakIsS0FDQTtJQUVBLE1BQU0scUJBQXFCO0lBQzNCLElBQUk7SUFDSixJQUFJO01BQ0YsSUFBSSxVQUFVLEtBQ1osQ0FBQyxvQ0FBb0MsRUFBRSxLQUFLLHFCQUFxQixDQUFDLEVBQ2xFLEtBQUs7TUFDUCxNQUFNLE1BQU0sSUFBSSxxQkFBcUIsQ0FBQztNQUN0QyxJQUFJLENBQUMsS0FBSztRQUNSLFFBQVEsSUFBSTtRQUNaLFVBQVUsS0FDUixDQUFDLGNBQWMsRUFBRSxLQUFLLHdCQUF3QixDQUFDLEVBQy9DLEtBQUs7UUFDUCxNQUFNLE1BQU0sSUFBSSxrQkFBa0IsQ0FBQztRQUNuQyxRQUFRLE9BQU8sQ0FBQyxDQUFDLDBCQUEwQixFQUFFLElBQUssSUFBSSxDQUFDLEVBQUUsQ0FBQztNQUM1RCxPQUFPO1FBQ0wsUUFBUSxJQUFJO01BQ2Q7SUFDRixFQUFFLE9BQU8sR0FBRztNQUNWLE1BQU0sRUFBRSxPQUFPO0lBQ2pCO0lBQ0EsbUJBQW1CLE1BQU07SUFDekIsT0FBTztFQUNUO0FBQ0YsRUFBRSJ9